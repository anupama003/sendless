"""Flagsmith decides every nudge. `LocalFlags` mirrors the same rules for offline dry runs and tests."""

from __future__ import annotations

import hashlib
import logging
import threading
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any, Protocol

from flagsmith.exceptions import FlagsmithFeatureDoesNotExistError

from sendless.config import Settings
from sendless.experiment import (
    ARMS,
    CHANNEL_FLAG,
    CHANNELS,
    DEFAULT_WHATSAPP_COST_INR,
    DISCOUNT_FLAG,
    EXPERIMENT_FLAG,
    KILL_SWITCH,
    MESSAGE_COST_FLAG,
)

logger = logging.getLogger(__name__)
MAX_DISCOUNT_PERCENT = 50
MAX_MESSAGE_COST_INR = 100.0
Traits = Mapping[str, bool | int | str]


@dataclass(frozen=True)
class NudgePlan:
    arm: str
    channel: str
    discount_percent: int
    in_experiment: bool  # False once the experiment has ended and a winner is rolled out
    message_cost: float = 0.0  # rupees this nudge costs to send (0 for email and for holdout)


@dataclass(frozen=True)
class FlagConfig:
    """What the console shows: the live values behind every decision."""
    nudges_enabled: bool
    default_channel: str
    discount_percent: str
    whatsapp_cost: str  # "not set" when the flag doesn't exist yet
    control_value: str
    source: str  # "flagsmith" | "local"


class Flags(Protocol):
    def plan(self, shopper_id: str, traits: Traits) -> NudgePlan | None:
        """The nudge for an abandoned cart, or None when the kill switch is off."""

    def track(self, shopper_id: str, event: str, value: float | None = None) -> None: ...

    def config(self) -> FlagConfig: ...

    def close(self) -> None: ...


def parse_discount(value: object) -> int:
    try:
        percent = int(str(value).strip())
    except ValueError as exc:
        raise ValueError(f"{DISCOUNT_FLAG} must be a whole number, got {value!r}") from exc
    if not 1 <= percent <= MAX_DISCOUNT_PERCENT:
        raise ValueError(f"{DISCOUNT_FLAG} must be between 1 and {MAX_DISCOUNT_PERCENT}, got {percent}")
    return percent


def parse_cost(value: object) -> float:
    try:
        cost = float(str(value).strip())
    except ValueError as exc:
        raise ValueError(f"{MESSAGE_COST_FLAG} must be a number of rupees, got {value!r}") from exc
    if not 0.0 <= cost <= MAX_MESSAGE_COST_INR:
        raise ValueError(f"{MESSAGE_COST_FLAG} must be between 0 and {MAX_MESSAGE_COST_INR}, got {cost}")
    return cost


def _checked(value: object, allowed: tuple[str, ...], flag: str) -> str:
    text = str(value)
    if text not in allowed:
        raise ValueError(f"flag {flag!r} served {text!r}; expected one of {allowed}")
    return text


class FlagsmithFlags:
    def __init__(self, client: Any) -> None:
        self._client = client
        self._warned_cost = False

    def _whatsapp_cost(self, flags: Any) -> float:
        try:
            return parse_cost(flags.get_feature_value(MESSAGE_COST_FLAG))
        except FlagsmithFeatureDoesNotExistError:
            if not self._warned_cost:  # visible in the logs and on the console, never silent
                logger.warning("Flag %s is missing: using the published rate of ₹%s per WhatsApp message",
                               MESSAGE_COST_FLAG, DEFAULT_WHATSAPP_COST_INR)
                self._warned_cost = True
            return DEFAULT_WHATSAPP_COST_INR

    def plan(self, shopper_id: str, traits: Traits) -> NudgePlan | None:
        # One call sets the traits and evaluates the segment override on nudge_channel.
        flags = self._client.get_identity_flags(shopper_id, traits=dict(traits))
        if not flags.is_feature_enabled(KILL_SWITCH):
            return None
        channel = _checked(flags.get_feature_value(CHANNEL_FLAG), CHANNELS, CHANNEL_FLAG)
        discount = parse_discount(flags.get_feature_value(DISCOUNT_FLAG))
        cost = self._whatsapp_cost(flags) if channel == "whatsapp" else 0.0
        # get_experiment_flag also records the $flag_exposure event for this shopper.
        flag = self._client.get_experiment_flag(EXPERIMENT_FLAG, identifier=shopper_id, traits=dict(traits))
        arm = _checked(flag.value, ARMS, EXPERIMENT_FLAG)
        experiment = getattr(flag, "experiment", None)
        return NudgePlan(arm, channel, discount, bool(experiment and experiment.in_experiment), cost)

    def track(self, shopper_id: str, event: str, value: float | None = None) -> None:
        self._client.track_event(event, identifier=shopper_id, value=value)

    def config(self) -> FlagConfig:
        flags = self._client.get_environment_flags()

        def value(name: str) -> str:
            try:
                return str(flags.get_feature_value(name))
            except FlagsmithFeatureDoesNotExistError:
                return "not set"

        return FlagConfig(
            nudges_enabled=flags.is_feature_enabled(KILL_SWITCH), default_channel=value(CHANNEL_FLAG),
            discount_percent=value(DISCOUNT_FLAG), whatsapp_cost=value(MESSAGE_COST_FLAG),
            control_value=value(EXPERIMENT_FLAG), source="flagsmith",
        )

    def close(self) -> None:
        self._client.close()


class LocalFlags:
    """Hash bucketing and the same channel rule as the Flagsmith segment. Sends nothing."""

    def __init__(self, discount_percent: int, salt: str = "sendless",
                 whatsapp_cost: float = DEFAULT_WHATSAPP_COST_INR) -> None:
        self._discount = parse_discount(discount_percent)
        self._cost = parse_cost(whatsapp_cost)
        self._salt = salt
        self._lock = threading.Lock()
        self._tracked: tuple[tuple[str, str, float | None], ...] = ()

    @property
    def tracked(self) -> tuple[tuple[str, str, float | None], ...]:
        return self._tracked

    def plan(self, shopper_id: str, traits: Traits) -> NudgePlan:
        digest = hashlib.sha256(f"{self._salt}:{shopper_id}".encode()).digest()
        arm = ARMS[int.from_bytes(digest[:8], "big") % len(ARMS)]
        channel = "whatsapp" if traits.get("whatsapp_opt_in") else "email"
        return NudgePlan(arm, channel, self._discount, True, self._cost if channel == "whatsapp" else 0.0)

    def track(self, shopper_id: str, event: str, value: float | None = None) -> None:
        with self._lock:
            self._tracked = (*self._tracked, (shopper_id, event, value))

    def config(self) -> FlagConfig:
        return FlagConfig(True, "whatsapp", str(self._discount), str(self._cost), "reminder", "local")

    def close(self) -> None:
        return None


def build_flags(settings: Settings) -> Flags:
    if settings.flags_mode == "local":
        return LocalFlags(settings.local_discount_percent)
    from flagsmith import EventProcessorConfig, Flagsmith

    options: dict[str, Any] = {"api_url": settings.flagsmith_api_url} if settings.flagsmith_api_url else {}
    client = Flagsmith(
        environment_key=settings.flagsmith_environment_key,
        enable_events=True,
        event_processor_config=EventProcessorConfig(max_buffer_items=1),  # send each event right away
        **options,
    )
    return FlagsmithFlags(client)
