"""A large pretend dataset for a medium-to-large online retailer.

`sendless dataset` generates hundreds of thousands of shopping sessions from
retail.toml, a profile whose numbers come from published benchmarks wherever
they exist. Each shopper behaves through the same model as the storefront
simulator (sim/model.py), and discounts are priced the same way the shop
prices them (catalog.discount_amount).

It does not go through the web app or Flagsmith. At this size that would take
hours, and it would use up Flagsmith's free 50,000 API requests a month many
times over. Arms are assigned at random here, as Flagsmith would. The rows land
in the same SQLite tables, so `sendless verdict`, `sendless economics` and the
console read them like any other traffic, under the label `sim:retail`.
"""

from __future__ import annotations

import csv
import math
import random
import sqlite3
import tomllib
from collections.abc import Sequence
from dataclasses import dataclass, fields, replace
from pathlib import Path
from statistics import fmean
from typing import TypeVar

from sendless.catalog import discount_amount
from sendless.experiment import ARMS, DISCOUNT, HOLDOUT, REMINDER
from sendless.nudges import compose_message
from sendless.sim.model import Message, Population, draw_persona, respond
from sendless.store import Exposure, Store

DEFAULT_PROFILE = Path(__file__).with_name("retail.toml")
SOURCE = "sim:retail"
DAY_S = 86_400.0
HOUR_S = 3_600.0
MEAN_RETURN_DELAY_S = 6 * HOUR_S  # ASSUMPTION: most comeback happens within a day of the message
_BEHAVIOUR = frozenset(f.name for f in fields(Population))
_Shared = TypeVar("_Shared", "DeviceProfile", "Reason")


@dataclass(frozen=True)
class DeviceProfile:
    name: str
    share: float
    abandonment: float  # share of this device's carts that are left behind


@dataclass(frozen=True)
class Reason:
    name: str
    share: float
    overrides: tuple[tuple[str, float], ...]  # behaviour this reason changes


@dataclass(frozen=True)
class RetailProfile:
    discount_percent: int
    cart_value_mean: float
    cart_value_spread: float
    gross_margin: float
    whatsapp_cost: float
    email_cost: float
    days: int
    devices: tuple[DeviceProfile, ...]
    behaviour: Population
    reasons: tuple[Reason, ...]
    targets: tuple[tuple[str, float], ...]


def _shares(kind: str, items: Sequence[DeviceProfile | Reason]) -> None:
    total = sum(item.share for item in items)
    if not items or abs(total - 1.0) > 1e-6:
        raise ValueError(f"retail profile {kind} shares must add up to 1, got {total:g}")


def _reason(raw: dict, behaviour: Population) -> Reason:
    name, share = str(raw.pop("name")), float(raw.pop("share"))
    unknown = set(raw) - _BEHAVIOUR
    if unknown:
        raise ValueError(f"reason {name!r} changes unknown behaviour: {', '.join(sorted(unknown))}")
    overrides = tuple((key, float(value)) for key, value in raw.items())
    replace(behaviour, **dict(overrides))  # out-of-range values fail here, before generating anything
    return Reason(name, share, overrides)


def load_profile(path: Path = DEFAULT_PROFILE) -> RetailProfile:
    raw = tomllib.loads(path.read_text(encoding="utf-8"))
    try:
        store, b = raw["store"], raw["behaviour"]
        behaviour = Population(
            whatsapp_opt_in=float(store["whatsapp_opt_in"]), checkout_now=0.0, price_sensitive=0.0, max_items=1,
            organic_return=float(b["organic_return"]), read_whatsapp=float(b["read_whatsapp"]),
            read_email=float(b["read_email"]), click_reminder=float(b["click_reminder"]),
            click_discount_sensitive=float(b["click_discount_sensitive"]),
            click_discount_other=float(b["click_discount_other"]),
            annoyance_when_read=float(b["annoyance_when_read"]), buy_default=float(b["buy_default"]),
            buy_sensitive_full_price=float(b["buy_sensitive_full_price"]),
            buy_sensitive_discount=float(b["buy_sensitive_discount"]),
        )
        profile = RetailProfile(
            discount_percent=int(store["discount_percent"]), cart_value_mean=float(store["cart_value_mean"]),
            cart_value_spread=float(store["cart_value_spread"]), gross_margin=float(store["gross_margin"]),
            whatsapp_cost=float(store["whatsapp_cost"]), email_cost=float(store["email_cost"]),
            days=int(store["days"]),
            devices=tuple(DeviceProfile(str(d["name"]), float(d["share"]), float(d["abandonment"]))
                          for d in raw["device"]),
            behaviour=behaviour,
            reasons=tuple(_reason(dict(r), behaviour) for r in raw["reason"]),
            targets=tuple((str(k), float(v)) for k, v in raw["targets"].items()),
        )
    except KeyError as exc:
        raise ValueError(f"{path} is missing {exc}") from exc
    _shares("device", profile.devices)
    _shares("reason", profile.reasons)
    if not all(0 <= d.abandonment <= 1 for d in profile.devices) or not 0 < profile.gross_margin < 1:
        raise ValueError("device abandonment must be between 0 and 1, and gross_margin between 0 and 1")
    if profile.cart_value_mean <= 0 or profile.cart_value_spread < 0 or profile.days < 1:
        raise ValueError("cart_value_mean must be above 0, cart_value_spread 0 or more, days at least 1")
    return profile


def _pick(items: Sequence[_Shared], rng: random.Random) -> _Shared:
    return rng.choices(items, weights=[item.share for item in items])[0]


@dataclass(frozen=True)
class RetailRow:
    """One abandoned cart: the experiment row, plus what only a dataset can know about it."""
    exposure: Exposure
    device: str
    reason: str
    read: bool
    clicked: bool


@dataclass(frozen=True)
class Dataset:
    sessions: int  # shopping sessions with a cart, abandoned or not
    rows: tuple[RetailRow, ...]  # the abandoned ones, which enter the experiment


def _cart_value(profile: RetailProfile, rng: random.Random) -> int:
    sigma = profile.cart_value_spread
    mu = math.log(profile.cart_value_mean) - sigma**2 / 2  # so the mean comes out at cart_value_mean
    return max(99, round(rng.lognormvariate(mu, sigma)))


def _abandoned_cart(profile: RetailProfile, index: int, arm: str, device: str, rng: random.Random,
                    started: float) -> RetailRow:
    reason = _pick(profile.reasons, rng)
    pop = replace(profile.behaviour, **dict(reason.overrides))
    persona = draw_persona(pop, rng)
    channel = "whatsapp" if persona.whatsapp_opt_in else "email"
    value = _cart_value(profile, rng)
    offer = profile.discount_percent if arm == DISCOUNT else None
    message = None if arm == HOLDOUT else Message(channel, offer)
    response = respond(persona, message, pop)
    abandoned_at = started + rng.uniform(0, profile.days * DAY_S)
    came_back_at = abandoned_at + HOUR_S + rng.expovariate(1 / MEAN_RETURN_DELAY_S)
    given = discount_amount(value, offer) if offer and response.buys and response.via_link else 0
    cost = 0.0 if message is None else (profile.whatsapp_cost if channel == "whatsapp" else profile.email_cost)
    exposure = Exposure(
        shopper_id=f"s-{rng.getrandbits(128):032x}", arm=arm, channel=channel,
        discount_percent=profile.discount_percent, in_experiment=True, source=SOURCE, cart_value=value,
        abandoned_at=abandoned_at, message=compose_message(arm, profile.discount_percent),
        clicked_at=came_back_at if response.via_link else None,
        opted_out_at=abandoned_at + HOUR_S if response.opted_out else None,
        returned_at=came_back_at if response.returns else None,
        ordered_at=came_back_at + 300 if response.buys else None,
        revenue=value - given if response.buys else None, discount_given=given if response.buys else None,
        message_cost=cost,
    )
    return RetailRow(exposure, device, reason.name, response.read, response.via_link)


def generate(profile: RetailProfile, sessions: int, seed: int = 1, weights: Sequence[float] = (1, 1, 1),
             started: float = 1_790_000_000.0) -> Dataset:
    """`sessions` carts; the ones left behind are split across the arms in proportion to `weights`."""
    if sessions < 1:
        raise ValueError("sessions must be at least 1")
    if len(weights) != len(ARMS) or min(weights) < 0 or sum(weights) <= 0:
        raise ValueError(f"weights must be {len(ARMS)} non-negative numbers ({', '.join(ARMS)})")
    rows = []
    for index in range(sessions):
        rng = random.Random(f"{seed}:{index}")
        device = _pick(profile.devices, rng)
        if rng.random() >= device.abandonment:
            continue  # paid straight away; never in the experiment
        arm = rng.choices(ARMS, weights=weights)[0]
        rows.append(_abandoned_cart(profile, index, arm, device.name, rng, started))
    return Dataset(sessions, tuple(rows))


@dataclass(frozen=True)
class Calibration:
    name: str
    target: float
    achieved: float


def calibration(profile: RetailProfile, data: Dataset) -> tuple[Calibration, ...]:
    """Achieved against the published benchmarks in retail.toml [targets]."""
    emailed = [r for r in data.rows if r.exposure.arm == REMINDER and r.exposure.channel == "email"]
    holdout = [r for r in data.rows if r.exposure.arm == HOLDOUT]
    measured = {
        "email_open": lambda: fmean(r.read for r in emailed),
        "email_click": lambda: fmean(r.clicked for r in emailed),
        "email_placed_order": lambda: fmean(r.exposure.ordered_at is not None for r in emailed),
        "email_unsubscribe": lambda: fmean(r.exposure.opted_out_at is not None for r in emailed),
        "holdout_order": lambda: fmean(r.exposure.ordered_at is not None for r in holdout),
    }
    if not emailed or not holdout:
        raise ValueError("not enough data to calibrate: generate more sessions")
    return tuple(Calibration(name, target, measured[name]()) for name, target in profile.targets if name in measured)


_EXPOSURE_COLUMNS = tuple(f.name for f in fields(Exposure))


def write_db(data: Dataset, path: Path) -> None:
    """Add the dataset to a SendLess database, so verdict, economics and the console can read it."""
    if path.exists():
        raise ValueError(f"{path} already exists; delete it or choose another --db")
    Store(path)  # creates the tables
    exposures = [r.exposure for r in data.rows]
    with sqlite3.connect(path) as db:
        db.executemany("INSERT INTO shoppers VALUES (?, ?, ?, ?)",
                       [(e.shopper_id, e.source, int(e.channel == "whatsapp"), e.abandoned_at) for e in exposures])
        placeholders = ", ".join("?" * len(_EXPOSURE_COLUMNS))
        db.executemany(f"INSERT INTO exposures ({', '.join(_EXPOSURE_COLUMNS)}) VALUES ({placeholders})",
                       [tuple(getattr(e, c) for c in _EXPOSURE_COLUMNS) for e in exposures])


def write_csv(data: Dataset, path: Path) -> None:
    """One line per abandoned cart, with the device and reason a database row doesn't keep."""
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(("shopper_id", "device", "reason", "arm", "channel", "cart_value", "read", "clicked",
                         "came_back", "ordered", "paid", "discount_given", "message_cost", "opted_out"))
        for r in data.rows:
            e = r.exposure
            writer.writerow((e.shopper_id, r.device, r.reason, e.arm, e.channel, e.cart_value, int(r.read),
                             int(r.clicked), int(e.returned_at is not None), int(e.ordered_at is not None),
                             e.revenue or 0, e.discount_given or 0, e.message_cost, int(e.opted_out_at is not None)))
