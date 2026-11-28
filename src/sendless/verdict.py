"""Local Bayesian read-out of the experiment, from the app's own database.

Flagsmith's dashboard is the source of truth. This gives the same kind of
answer offline, so the sweep can run without Flagsmith and the two can be
cross-checked.

Decision rule, fixed before the first run, and read ONCE after the planned
traffic (re-reading it until it says SWITCH would inflate false wins):
  1. Every arm needs MIN_CARTS_PER_ARM abandoned carts, otherwise keep collecting.
  2. A challenger (holdout or discount) is held back if there is a HARM_THRESHOLD
     chance it makes more shoppers opt out than the reminder.
  3. The challenger most likely to earn more revenue per abandoned cart than the
     reminder replaces it if that chance is at least WIN_THRESHOLD. Otherwise keep
     the reminder.
"""

from __future__ import annotations

import random
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from statistics import fmean
from types import MappingProxyType

from sendless.experiment import ARMS, CONTROL, HOLDOUT
from sendless.store import Exposure

WIN_THRESHOLD = 0.95
HARM_THRESHOLD = 0.90
MIN_CARTS_PER_ARM = 50
DRAWS = 4000
SEED = 7


@dataclass(frozen=True)
class ArmStats:
    arm: str
    carts: int
    returned: float  # share of abandoned carts whose shopper came back
    ordered: float
    revenue_per_cart: float
    opted_out: float
    discount_given: int  # total rupees given away


@dataclass(frozen=True)
class Verdict:
    decision: str  # COLLECTING | KEEP | SWITCH
    arm: str | None
    reason: str
    arms: tuple[ArmStats, ...]
    p_more_revenue: Mapping[str, float]  # P(arm earns more per cart than the reminder)
    p_more_returns: Mapping[str, float]  # P(arm brings back more shoppers than the reminder)


def select(exposures: Sequence[Exposure], source: str = "") -> tuple[Exposure, ...]:
    """Rows in the running experiment, optionally only one traffic source ('real', 'sim', 'sim:main')."""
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
            opted_out=_rate(rows, lambda e: e.opted_out_at is not None),
            discount_given=sum(e.discount_given or 0 for e in rows),
        ))
    return tuple(stats)


def _rate_draws(hits: int, n: int, rng: random.Random) -> list[float]:
    return [rng.betavariate(1 + hits, 1 + n - hits) for _ in range(DRAWS)]


def _mean_draws(values: Sequence[float], rng: random.Random) -> list[float]:
    """Bayesian bootstrap (Dirichlet weights): no normality assumption, so mostly-zero revenue is fine."""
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
    short = [s.arm for s in stats if s.carts < MIN_CARTS_PER_ARM]
    if short:
        return Verdict("COLLECTING", None, f"Need {MIN_CARTS_PER_ARM}+ abandoned carts per arm (short: "
                       f"{', '.join(short)}).", stats, MappingProxyType({}), MappingProxyType({}))
    rng = random.Random(SEED)
    by_arm = {arm: [e for e in rows if e.arm == arm] for arm in ARMS}
    revenue = {a: _mean_draws([e.revenue or 0 for e in r], rng) for a, r in by_arm.items()}
    returns = {a: _rate_draws(sum(e.returned_at is not None for e in r), len(r), rng) for a, r in by_arm.items()}
    opt_outs = {a: _rate_draws(sum(e.opted_out_at is not None for e in r), len(r), rng) for a, r in by_arm.items()}
    challengers = [a for a in ARMS if a != CONTROL]
    p_revenue = {a: _p_greater(revenue[a], revenue[CONTROL]) for a in challengers}
    p_returns = {a: _p_greater(returns[a], returns[CONTROL]) for a in challengers}
    held = {a for a in challengers if _p_greater(opt_outs[a], opt_outs[CONTROL]) >= HARM_THRESHOLD}
    eligible = [a for a in challengers if a not in held]
    best = max(eligible, key=lambda a: p_revenue[a], default=None)
    frozen_revenue, frozen_returns = MappingProxyType(p_revenue), MappingProxyType(p_returns)
    if best is not None and p_revenue[best] >= WIN_THRESHOLD:
        what = "send nothing" if best == HOLDOUT else f"send the {best}"
        reason = f"{p_revenue[best]:.0%} chance that '{what}' earns more per abandoned cart than the reminder."
        return Verdict("SWITCH", best, reason, stats, frozen_revenue, frozen_returns)
    note = f" Held for opt-outs: {', '.join(sorted(held))}." if held else ""
    reason = f"Nothing beats the reminder on revenue per abandoned cart with {WIN_THRESHOLD:.0%} confidence.{note}"
    return Verdict("KEEP", CONTROL, reason, stats, frozen_revenue, frozen_returns)


def render(verdict: Verdict) -> str:
    lines = [(f"{'arm':<10}{'carts':>7}{'came back':>11}{'ordered':>9}{'₹/cart':>9}{'opt-out':>9}{'₹ given':>9}"
             f"{'P(more ₹ than reminder)':>26}")]
    for s in verdict.arms:
        p = verdict.p_more_revenue.get(s.arm)
        lines.append(f"{s.arm:<10}{s.carts:>7}{s.returned:>11.1%}{s.ordered:>9.1%}{s.revenue_per_cart:>9.0f}"
                     f"{s.opted_out:>9.1%}{s.discount_given:>9}{'' if p is None else f'{p:.0%}':>26}")
    lines.append("")
    lines.append(f"{verdict.decision}: {verdict.reason}")
    return "\n".join(lines)
