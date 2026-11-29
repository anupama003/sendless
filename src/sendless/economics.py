"""What the experiment is worth in money: revenue, discount, messaging cost, profit, and savings at scale.

Everything is measured per abandoned cart in each arm, then multiplied by the
merchant's own volume. Three things a messaging dashboard doesn't show:
  - profit, not revenue: every order costs the goods (cart value x (1 - gross margin)),
    and a discount comes straight out of the margin;
  - incremental, not attributed: dashboards credit a message with every order that
    follows it; the holdout shows how many would have happened anyway;
  - the cost of each extra order a discount buys, compared with a plain reminder.
Intervals are 90%, from the normal approximation to a difference of means.
"""

from __future__ import annotations

import math
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from statistics import covariance, fmean, pvariance
from types import MappingProxyType

from sendless.experiment import ARMS, DISCOUNT, HOLDOUT, REMINDER
from sendless.store import Exposure
from sendless.verdict import net_revenue, select

Z_90 = 1.644854
MONTHS_PER_YEAR = 12
MAX_MONTHLY_CARTS = 1_000_000_000  # more abandoned carts a month than any shop has; keeps the arithmetic sane


def gross_profit(e: Exposure, margin: float) -> float:
    """What the shop keeps from this cart after the goods, the discount and the message."""
    goods = e.cart_value * (1 - margin) if e.ordered_at is not None else 0.0
    return (e.revenue or 0) - goods - e.message_cost


@dataclass(frozen=True)
class Gap:
    """arm minus another arm, per abandoned cart, with a 90% interval."""
    mean: float
    low: float
    high: float


def _gap(a: Sequence[float], b: Sequence[float]) -> Gap:
    mean = fmean(a) - fmean(b)
    se = math.sqrt(pvariance(a) / len(a) + pvariance(b) / len(b))
    return Gap(mean, mean - Z_90 * se, mean + Z_90 * se)


@dataclass(frozen=True)
class ArmMoney:
    arm: str
    carts: int
    orders: int
    revenue: float  # per abandoned cart, after discount
    discount: float
    message_cost: float
    net: float  # revenue - message cost (the verdict's metric)
    profit: float  # net - cost of goods
    attributed: float  # per cart, if a dashboard credits the message with every order after it
    attributed_click: float  # per cart, if it credits only orders from shoppers who tapped the message
    net_vs_holdout: Gap | None
    profit_vs_holdout: Gap | None


@dataclass(frozen=True)
class Economics:
    margin: float
    arms: tuple[ArmMoney, ...]
    discount_per_extra_order: float | None  # ₹ of discount per order the discount adds over the reminder
    discount_vs_reminder: Gap  # profit per cart, discount minus reminder
    break_even_margin: Gap | None  # the discount keeps more profit than the reminder only above this margin
    profit_gaps: Mapping[tuple[str, str], Gap]  # (a, b) -> profit per cart, a minus b

    def arm(self, name: str) -> ArmMoney:
        return next(a for a in self.arms if a.arm == name)

    def best_by_profit(self) -> ArmMoney:
        return max(self.arms, key=lambda a: a.profit)


def _ordered_value(e: Exposure) -> float:
    return float(e.cart_value) if e.ordered_at is not None else 0.0


def _share(value: float) -> float:
    return min(1.0, max(0.0, value))


def _break_even(discount: Sequence[Exposure], reminder: Sequence[Exposure]) -> Gap | None:
    """Margin m where both keep the same profit: net gap = extra goods sold x (1 - m), so m = 1 - net gap / goods gap.

    A ratio of two small differences is noisy, so it comes with a 90% interval (delta method).
    """
    arms = [([net_revenue(e) for e in rows], [_ordered_value(e) for e in rows]) for rows in (discount, reminder)]
    (net_d, goods_d), (net_r, goods_r) = arms
    net_gap, goods_gap = fmean(net_d) - fmean(net_r), fmean(goods_d) - fmean(goods_r)
    var_goods = sum(pvariance(g) / len(g) for _, g in arms)
    if goods_gap - Z_90 * math.sqrt(var_goods) <= 0:
        return None  # the discount doesn't clearly sell more goods, so the ratio would be noise
    ratio = net_gap / goods_gap
    var_net = sum(pvariance(n) / len(n) for n, _ in arms)
    cov = sum(covariance(n, g) / len(n) for n, g in arms)
    se = math.sqrt(max(0.0, var_net - 2 * ratio * cov + ratio**2 * var_goods)) / goods_gap
    return Gap(_share(1 - ratio), _share(1 - ratio - Z_90 * se), _share(1 - ratio + Z_90 * se))


def analyse(exposures: Sequence[Exposure], margin: float, source: str = "") -> Economics:
    if not 0 < margin < 1:
        raise ValueError("gross margin must be between 0 and 1 (for example 0.45)")
    rows = select(exposures, source)
    by_arm = {arm: [e for e in rows if e.arm == arm] for arm in ARMS}
    if any(len(r) < 2 for r in by_arm.values()):
        raise ValueError("each arm needs at least 2 abandoned carts")
    holdout_net = [net_revenue(e) for e in by_arm[HOLDOUT]]
    holdout_profit = [gross_profit(e, margin) for e in by_arm[HOLDOUT]]
    arms = []
    for arm, r in by_arm.items():
        net, profit = [net_revenue(e) for e in r], [gross_profit(e, margin) for e in r]
        revenue = fmean(e.revenue or 0 for e in r)
        arms.append(ArmMoney(
            arm=arm, carts=len(r), orders=sum(e.ordered_at is not None for e in r), revenue=revenue,
            discount=fmean(e.discount_given or 0 for e in r), message_cost=fmean(e.message_cost for e in r),
            net=fmean(net), profit=fmean(profit), attributed=0.0 if arm == HOLDOUT else revenue,
            attributed_click=fmean((e.revenue or 0) if e.clicked_at is not None else 0 for e in r),
            net_vs_holdout=None if arm == HOLDOUT else _gap(net, holdout_net),
            profit_vs_holdout=None if arm == HOLDOUT else _gap(profit, holdout_profit),
        ))
    reminder, discount = (next(a for a in arms if a.arm == name) for name in (REMINDER, DISCOUNT))
    extra_orders = discount.orders / discount.carts - reminder.orders / reminder.carts
    per_extra = discount.discount / extra_orders if extra_orders > 0 else None
    profits = {arm: [gross_profit(e, margin) for e in r] for arm, r in by_arm.items()}
    gaps = MappingProxyType({(a, b): _gap(profits[a], profits[b]) for a in ARMS for b in ARMS if a != b})
    return Economics(margin, tuple(arms), per_extra, gaps[(DISCOUNT, REMINDER)],
                     _break_even(by_arm[DISCOUNT], by_arm[REMINDER]), gaps)


def inr(amount: float) -> str:
    sign = "-" if amount < 0 else ""
    amount = abs(amount)
    if amount >= 1e7:
        return f"{sign}₹{amount / 1e7:,.2f} crore"
    if amount >= 1e5:
        return f"{sign}₹{amount / 1e5:,.2f} lakh"
    return f"{sign}₹{amount:,.0f}"


def render(econ: Economics, monthly_carts: int, current: str) -> str:
    """The money report for a merchant with `monthly_carts` abandoned carts a month who sends `current` today."""
    if not 1 <= monthly_carts <= MAX_MONTHLY_CARTS:
        raise ValueError(f"monthly abandoned carts must be between 1 and {MAX_MONTHLY_CARTS:,}")
    if current not in ARMS:
        raise ValueError(f"current practice must be one of {', '.join(ARMS)}")
    yearly = monthly_carts * MONTHS_PER_YEAR
    lines = [f"Per abandoned cart (gross margin {econ.margin:.0%}):",
             (f"{'arm':<10}{'carts':>9}{'orders':>8}{'revenue':>9}{'discount':>9}{'messages':>9}"
             f"{'net':>8}{'profit':>8}{'profit vs holdout (90%)':>28}")]
    for a in econ.arms:
        gap = a.profit_vs_holdout
        interval = "" if gap is None else f"{gap.mean:+.1f} ({gap.low:+.1f} to {gap.high:+.1f})"
        lines.append(f"{a.arm:<10}{a.carts:>9,}{a.orders:>8,}{a.revenue:>9.1f}{a.discount:>9.1f}{a.message_cost:>9.2f}"
                     f"{a.net:>8.1f}{a.profit:>8.1f}{interval:>28}")
    lines += ["", f"At {monthly_carts:,} abandoned carts a month ({yearly:,} a year):"]
    for name in (REMINDER, DISCOUNT):
        a = econ.arm(name)
        lines.append(f"  {name:<9} a dashboard credits it with {inr(a.attributed * yearly)} a year (every order after a "
                     f"message), or {inr(a.attributed_click * yearly)} (only orders after a tap); it really adds "
                     f"{inr(a.net_vs_holdout.mean * yearly)} of revenue and {inr(a.profit_vs_holdout.mean * yearly)} "
                     f"of profit over sending nothing.")
    if econ.discount_per_extra_order is not None:
        lines.append(f"  Each extra order the discount wins over the reminder costs {inr(econ.discount_per_extra_order)}"
                     " in discount.")
    gap = econ.discount_vs_reminder
    lines.append(f"  Discount minus reminder: {gap.mean:+.1f} ₹ profit per cart (90%: {gap.low:+.1f} to {gap.high:+.1f}),"
                 f" or {inr(gap.mean * yearly)} a year.")
    if econ.break_even_margin is not None:
        be = econ.break_even_margin
        lines.append(f"  The discount keeps more profit than the reminder only if your gross margin is above about "
                     f"{be.mean:.0%} (90%: {be.low:.0%} to {be.high:.0%}).")
    lines.append("  " + recommendation(econ, current, yearly))
    return "\n".join(lines)


def recommendation(econ: Economics, current: str, yearly_carts: int) -> str:
    """Switch only when the 90% interval says the better arm really keeps more profit."""
    best = econ.best_by_profit()
    if best.arm == current:
        runner_up = max((a for a in econ.arms if a.arm != current), key=lambda a: a.profit)
        if econ.profit_gaps[(current, runner_up.arm)].low > 0:
            return f"Keep sending the {current}: it keeps the most profit, and the gap is clear."
        return (f"Keep sending the {current} for now: it keeps the most profit, but the {runner_up.arm} is within "
                "the noise. Run longer before deciding.")
    gap = econ.profit_gaps[(best.arm, current)]
    if gap.low > 0:
        return (f"Switch from the {current} to the {best.arm}: about {inr(gap.mean * yearly_carts)} more profit a "
                f"year (90%: {inr(gap.low * yearly_carts)} to {inr(gap.high * yearly_carts)}).")
    return (f"The {best.arm} looks better than the {current} by {inr(gap.mean * yearly_carts)} a year, but that is "
            "within the noise. Run longer before switching.")
