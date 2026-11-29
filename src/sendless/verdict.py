"""Local Bayesian read-out of the experiment, from the app's own database.

Flagsmith's dashboard is the source of truth. This gives the same kind of
answer offline, adds the money view a merchant needs (revenue after discount
AND messaging cost), and says how many carts a real test would need.

Decision rule, fixed before the first run, and read ONCE after the planned
traffic (re-reading it until it says SWITCH would inflate false wins):
  1. Every arm needs MIN_CARTS_PER_ARM abandoned carts, otherwise keep collecting.
  2. A challenger (holdout or discount) is held back if there is a HARM_THRESHOLD
     chance it makes more shoppers opt out than the reminder.
  3. The challenger most likely to earn more NET revenue per abandoned cart than
     the reminder replaces it if that chance is at least WIN_THRESHOLD.
     Otherwise keep the reminder.
"""

from __future__ import annotations

import math
import random
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from statistics import fmean, pvariance
from types import MappingProxyType

from sendless.experiment import ARMS, CONTROL, HOLDOUT
from sendless.store import Exposure

WIN_THRESHOLD = 0.95
HARM_THRESHOLD = 0.90
MIN_CARTS_PER_ARM = 50
DRAWS = 4000
LARGE_SAMPLE = 2000  # above this many carts an arm's mean is close to normal, so draw from that instead
MIN_NONZERO_FOR_NORMAL = 200  # ...as long as enough of them have revenue; mostly-zero data stays on the bootstrap
SEED = 7
Z_ALPHA, Z_POWER = 1.959964, 0.841621  # two-sided 5% significance, 80% power


def net_revenue(e: Exposure) -> float:
    """What the abandoned cart earned the store: money paid (after any discount) minus messaging cost."""
    return (e.revenue or 0) - e.message_cost


@dataclass(frozen=True)
class ArmStats:
    arm: str
    carts: int
    returned: float  # share of abandoned carts whose shopper came back
    ordered: float
    revenue_per_cart: float  # paid after discount
    net_per_cart: float  # paid after discount, minus messaging cost
    opted_out: float
    discount_given: int  # total rupees given away
    message_cost: float  # total rupees spent on messages


@dataclass(frozen=True)
class Verdict:
    decision: str  # COLLECTING | KEEP | SWITCH
    arm: str | None
    reason: str
    arms: tuple[ArmStats, ...]
    p_more_net: Mapping[str, float]  # P(arm earns more net per cart than the reminder)
    p_more_returns: Mapping[str, float]  # P(arm brings back more shoppers than the reminder)
    carts_needed: Mapping[str, int | None]  # per arm, to detect today's net gap vs the reminder


def select(exposures: Sequence[Exposure], source: str = "") -> tuple[Exposure, ...]:
    """Rows in the running experiment, optionally only one traffic source ('real', 'sim', 'sim:v2')."""
    return tuple(e for e in exposures if e.in_experiment and e.source.startswith(source))


def _rate(rows: Sequence[Exposure], hit: Callable[[Exposure], bool]) -> float:
    return fmean(hit(e) for e in rows) if rows else 0.0


def summarize(exposures: Sequence[Exposure]) -> tuple[ArmStats, ...]:
    stats = []
    for arm in ARMS:
        rows = [e for e in exposures if e.arm == arm]
        stats.append(ArmStats(
            arm=arm, carts=len(rows),
            returned=_rate(rows, lambda e: e.returned_at is not None),
            ordered=_rate(rows, lambda e: e.ordered_at is not None),
            revenue_per_cart=fmean(e.revenue or 0 for e in rows) if rows else 0.0,
            net_per_cart=fmean(net_revenue(e) for e in rows) if rows else 0.0,
            opted_out=_rate(rows, lambda e: e.opted_out_at is not None),
            discount_given=sum(e.discount_given or 0 for e in rows),
            message_cost=round(sum(e.message_cost for e in rows), 2),
        ))
    return tuple(stats)


def carts_needed(a: Sequence[float], b: Sequence[float]) -> int | None:
    """Carts per arm to detect the observed gap between a and b (5% two-sided, 80% power). None if no gap."""
    if len(a) < 2 or len(b) < 2:
        return None
    gap = fmean(a) - fmean(b)
    if gap == 0:
        return None
    pooled = (pvariance(a) + pvariance(b)) / 2
    return math.ceil(2 * (Z_ALPHA + Z_POWER) ** 2 * pooled / gap**2)


def _rate_draws(hits: int, n: int, rng: random.Random) -> list[float]:
    return [rng.betavariate(1 + hits, 1 + n - hits) for _ in range(DRAWS)]


def _mean_draws(values: Sequence[float], rng: random.Random) -> list[float]:
    """Bayesian bootstrap (Dirichlet weights): no normality assumption, so mostly-zero revenue is fine.

    With more than LARGE_SAMPLE carts, MIN_NONZERO_FOR_NORMAL of them with revenue, the bootstrap is slow
    (DRAWS x carts) and the mean is close to normal (central limit theorem), so draws come from a normal
    with the sample mean and standard error.
    """
    if len(values) > LARGE_SAMPLE and sum(v != 0 for v in values) >= MIN_NONZERO_FOR_NORMAL:
        mean, se = fmean(values), math.sqrt(pvariance(values) / len(values))
        return [rng.gauss(mean, se) for _ in range(DRAWS)]
    draws = []
    for _ in range(DRAWS):
        weights = [rng.expovariate(1.0) for _ in values]
        draws.append(sum(w * v for w, v in zip(weights, values, strict=True)) / sum(weights))
    return draws


def _p_greater(a: Sequence[float], b: Sequence[float]) -> float:
    return sum(x > y for x, y in zip(a, b, strict=True)) / DRAWS


def decide(exposures: Sequence[Exposure]) -> Verdict:
    rows = select(exposures)
    stats = summarize(rows)
    by_arm = {arm: [e for e in rows if e.arm == arm] for arm in ARMS}
    needed = MappingProxyType({
        a: carts_needed([net_revenue(e) for e in by_arm[a]], [net_revenue(e) for e in by_arm[CONTROL]])
        for a in ARMS if a != CONTROL
    })
    short = [s.arm for s in stats if s.carts < MIN_CARTS_PER_ARM]
    if short:
        return Verdict("COLLECTING", None, f"Need {MIN_CARTS_PER_ARM}+ abandoned carts per arm (short: "
                       f"{', '.join(short)}).", stats, MappingProxyType({}), MappingProxyType({}), needed)
    rng = random.Random(SEED)
    net = {a: _mean_draws([net_revenue(e) for e in r], rng) for a, r in by_arm.items()}
    returns = {a: _rate_draws(sum(e.returned_at is not None for e in r), len(r), rng) for a, r in by_arm.items()}
    opt_outs = {a: _rate_draws(sum(e.opted_out_at is not None for e in r), len(r), rng) for a, r in by_arm.items()}
    challengers = [a for a in ARMS if a != CONTROL]
    p_net = MappingProxyType({a: _p_greater(net[a], net[CONTROL]) for a in challengers})
    p_returns = MappingProxyType({a: _p_greater(returns[a], returns[CONTROL]) for a in challengers})
    held = {a for a in challengers if _p_greater(opt_outs[a], opt_outs[CONTROL]) >= HARM_THRESHOLD}
    best = max((a for a in challengers if a not in held), key=lambda a: p_net[a], default=None)
    if best is not None and p_net[best] >= WIN_THRESHOLD:
        what = "send nothing" if best == HOLDOUT else f"send the {best}"
        reason = f"{p_net[best]:.0%} chance that '{what}' earns more net revenue per abandoned cart than the reminder."
        return Verdict("SWITCH", best, reason, stats, p_net, p_returns, needed)
    note = f" Held for opt-outs: {', '.join(sorted(held))}." if held else ""
    reason = (f"Nothing beats the reminder on net revenue per abandoned cart with {WIN_THRESHOLD:.0%} "
              f"confidence.{note}")
    return Verdict("KEEP", CONTROL, reason, stats, p_net, p_returns, needed)


def render(verdict: Verdict) -> str:
    lines = [
        (f"{'arm':<10}{'carts':>7}{'came back':>11}{'ordered':>9}{'₹ paid/cart':>13}{'₹ net/cart':>12}"
        f"{'opt-out':>9}{'₹ discount':>12}{'₹ messages':>12}{'P(net > reminder)':>19}")
    ]
    for s in verdict.arms:
        p = verdict.p_more_net.get(s.arm)
        lines.append(f"{s.arm:<10}{s.carts:>7}{s.returned:>11.1%}{s.ordered:>9.1%}{s.revenue_per_cart:>13.0f}"
                     f"{s.net_per_cart:>12.1f}{s.opted_out:>9.1%}{s.discount_given:>12}{s.message_cost:>12.0f}"
                     f"{'' if p is None else f'{p:.0%}':>19}")
    lines.append("")
    lines.append(f"{verdict.decision}: {verdict.reason}")
    for arm, n in verdict.carts_needed.items():
        need = "no measurable gap yet" if n is None else f"{n:,} abandoned carts per arm"
        lines.append(f"To confirm today's {arm}-vs-reminder gap in a real test (80% power): {need}.")
    return "\n".join(lines)
