"""An outside crowd: many kinds of simulated shoppers reaching the shop over its public link.

The plain simulator sends one calibrated kind of shopper, all at once, from
this machine. The crowd is wider:
  - several segments (deal hunters, loyal regulars, ...), each with its own behaviour;
  - phones and laptops in several languages (browser headers only);
  - people arriving one by one at random moments, pausing between clicks, and
    taking a while to act on a message.

It is still simulated, so its traffic is always labelled `sim:...`, never `real`.
"""

from __future__ import annotations

import logging
import random
import time
import tomllib
from collections import Counter
from collections.abc import Sequence
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, fields, replace
from pathlib import Path
from typing import TypeVar

import httpx

from sendless.sim.driver import POLL_INTERVAL_S, REQUEST_TIMEOUT_S, SimulationError, visit
from sendless.sim.model import Persona, Population, draw_persona
from sendless.web import SOURCE_HEADER, traffic_source

logger = logging.getLogger(__name__)
DEFAULT_CROWD = Path(__file__).with_name("crowd.toml")
SIMULATED_PREFIX = "sim:"
CROWD_POLL_S = 3.0  # a person checks their phone now and then, not twice a second
MAX_PAUSE_SHARE = 0.5  # the longest click pause must stay under half the abandonment window
_BEHAVIOUR = frozenset(f.name for f in fields(Population))
_Weighted = TypeVar("_Weighted", "Segment", "Device", "Language")


@dataclass(frozen=True)
class Segment:
    name: str
    share: float
    overrides: tuple[tuple[str, float], ...]  # population.toml numbers this segment changes


@dataclass(frozen=True)
class Device:
    name: str
    share: float
    user_agent: str


@dataclass(frozen=True)
class Language:
    code: str  # an Accept-Language header value
    share: float


@dataclass(frozen=True)
class Crowd:
    segments: tuple[Segment, ...]
    devices: tuple[Device, ...]
    languages: tuple[Language, ...]
    arrivals_per_minute: float
    think_s: tuple[float, float]
    return_after_s: tuple[float, float]


def _check_shares(kind: str, items: Sequence[Segment | Device | Language]) -> None:
    if not items:
        raise ValueError(f"crowd needs at least one {kind}")
    total = sum(item.share for item in items)
    if abs(total - 1.0) > 1e-6:
        raise ValueError(f"crowd {kind} shares must add up to 1, got {total:g}")


def _range(raw: Sequence[float], name: str) -> tuple[float, float]:
    low, high = (float(v) for v in raw)
    if not 0 <= low <= high:
        raise ValueError(f"crowd timing.{name} must be [low, high] with 0 <= low <= high")
    return low, high


def _segment(raw: dict) -> Segment:
    name, share = str(raw.pop("name")), float(raw.pop("share"))
    unknown = set(raw) - _BEHAVIOUR
    if unknown:
        raise ValueError(f"segment {name!r} changes unknown behaviour: {', '.join(sorted(unknown))}")
    return Segment(name, share, tuple((key, float(value)) for key, value in raw.items()))


def load_crowd(path: Path = DEFAULT_CROWD, base: Population | None = None) -> Crowd:
    raw = tomllib.loads(path.read_text(encoding="utf-8"))
    try:
        timing = raw["timing"]
        crowd = Crowd(
            segments=tuple(_segment(dict(s)) for s in raw["segment"]),
            devices=tuple(Device(str(d["name"]), float(d["share"]), str(d["user_agent"])) for d in raw["device"]),
            languages=tuple(Language(str(lang["code"]), float(lang["share"])) for lang in raw["language"]),
            arrivals_per_minute=float(timing["arrivals_per_minute"]),
            think_s=_range(timing["think_seconds"], "think_seconds"),
            return_after_s=_range(timing["return_after_seconds"], "return_after_seconds"),
        )
    except KeyError as exc:
        raise ValueError(f"{path} is missing {exc}") from exc
    if crowd.arrivals_per_minute <= 0:
        raise ValueError("crowd timing.arrivals_per_minute must be above 0")
    for kind, items in (("segment", crowd.segments), ("device", crowd.devices), ("language", crowd.languages)):
        _check_shares(kind, items)
    if base is None:
        from sendless.sim.model import load_population
        base = load_population()
    for segment in crowd.segments:  # fail now, not mid-run, if an override is out of range
        replace(base, **dict(segment.overrides))
    return crowd


def _pick(items: Sequence[_Weighted], rng: random.Random) -> _Weighted:
    return rng.choices(items, weights=[item.share for item in items])[0]


@dataclass(frozen=True)
class Visitor:
    segment: str
    device: str
    headers: tuple[tuple[str, str], ...]
    population: Population  # population.toml with this segment's changes
    persona: Persona


def draw_visitor(crowd: Crowd, base: Population, rng: random.Random) -> Visitor:
    segment, device, language = _pick(crowd.segments, rng), _pick(crowd.devices, rng), _pick(crowd.languages, rng)
    population = replace(base, **dict(segment.overrides))
    headers = (("user-agent", device.user_agent), ("accept-language", language.code))
    return Visitor(segment.name, device.name, headers, population, draw_persona(population, rng))


def arrival_offsets(crowd: Crowd, shoppers: int, rng: random.Random) -> tuple[float, ...]:
    """Seconds after the start at which each shopper arrives (random gaps, the configured rate on average)."""
    per_second = crowd.arrivals_per_minute / 60
    offsets, now = [], 0.0
    for _ in range(shoppers):
        now += rng.expovariate(per_second)
        offsets.append(now)
    return tuple(offsets)


@dataclass(frozen=True)
class CrowdSummary:
    shoppers: int
    outcomes: Counter
    segments: Counter
    devices: Counter
    errors: int


def run_crowd(base_url: str, crowd: Crowd, base: Population, shoppers: int, abandon_after_s: float,
              concurrency: int = 100, seed: int = 1, pace: float = 1.0, source: str = "sim:crowd") -> CrowdSummary:
    """Send `shoppers` crowd visitors to the shop. `pace` scales every wait: 1 is people's speed, 0 is instant."""
    if not traffic_source(source).startswith(SIMULATED_PREFIX):  # the shop's own rule, so it can't fall back to 'real'
        raise ValueError(f"crowd traffic is simulated, so its source must start with '{SIMULATED_PREFIX}' and use only "
                         "a-z, 0-9 and : _ . - (40 characters at most); otherwise the shop would file it as real")
    if shoppers < 1 or concurrency < 1 or pace < 0:
        raise ValueError("shoppers and concurrency must be at least 1, and pace can't be negative")
    if crowd.think_s[1] * pace >= abandon_after_s * MAX_PAUSE_SHARE:
        raise ValueError(f"a {crowd.think_s[1] * pace:g}s pause between clicks is too long for a {abandon_after_s:g}s "
                         "abandonment window: the bag would be abandoned while the shopper is still looking at it. "
                         "Lower --pace or raise --abandon-after")
    offsets = arrival_offsets(crowd, shoppers, random.Random(f"{seed}:arrivals"))
    visitors = [draw_visitor(crowd, base, random.Random(f"{seed}:{i}")) for i in range(shoppers)]
    wait_s = abandon_after_s + 30
    started = time.monotonic()

    def one(index: int) -> str:
        visitor, rng = visitors[index], random.Random(f"{seed}:{index}:pace")
        time.sleep(max(0.0, started + offsets[index] * pace - time.monotonic()))

        def pause(step: str) -> None:
            low, high = crowd.return_after_s if step == "return" else crowd.think_s
            time.sleep(rng.uniform(low, high) * pace)

        headers = {**dict(visitor.headers), SOURCE_HEADER: source}
        with httpx.Client(base_url=base_url, follow_redirects=True, timeout=REQUEST_TIMEOUT_S,
                          headers=headers) as client:
            try:
                return visit(client, visitor.persona, visitor.population, wait_s, pause,
                             poll_s=CROWD_POLL_S if pace else POLL_INTERVAL_S)
            except (httpx.HTTPError, SimulationError, ValueError, KeyError) as exc:  # ValueError: a non-JSON page
                logger.warning("Crowd shopper %d (%s) failed: %s", index, visitor.segment, exc)
                return "error"

    with ThreadPoolExecutor(max_workers=min(concurrency, shoppers)) as pool:
        outcomes = Counter(pool.map(one, range(shoppers)))
    return CrowdSummary(shoppers, outcomes, Counter(v.segment for v in visitors),
                        Counter(v.device for v in visitors), outcomes.get("error", 0))
