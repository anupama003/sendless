"""How much the retailer findings move with the random seed and with the discount assumptions.

Run:  .venv/bin/python scripts/retail_robustness.py
Prints the two tables quoted in docs/for-retailers.md, as Markdown. Takes a few minutes.
"""

from __future__ import annotations

from dataclasses import replace

from sendless.economics import analyse, inr
from sendless.sim.retail import generate, load_profile

SEEDS = (1, 2, 3, 4, 5)
SESSIONS = 200_000
MARGINS = (0.25, 0.35, 0.45, 0.60)
YEARLY_CARTS = 1_200_000  # 100,000 abandoned carts a month
SWEEP_SESSIONS = 100_000
CLICK_RATES = (0.12, 0.18, 0.30)  # price-motivated readers who tap an offer
BUY_RATES = (0.25, 0.35, 0.50)  # ...and buy with it


def _percent(gap) -> str:
    return "none" if gap is None else f"{gap.mean:.0%} ({gap.low:.0%}–{gap.high:.0%})"


def seeds_table() -> None:
    profile = load_profile()
    print(f"| Seed | Break-even margin (90%) | " + " | ".join(f"Discount − reminder at {m:.0%}" for m in MARGINS) + " |")
    print("|---|---|" + "---|" * len(MARGINS))
    for seed in SEEDS:
        rows = [r.exposure for r in generate(profile, SESSIONS, seed=seed).rows]
        cells = []
        for margin in MARGINS:
            gap = analyse(rows, margin).discount_vs_reminder
            clear = "clear" if gap.low > 0 or gap.high < 0 else "noise"
            cells.append(f"{gap.mean:+.1f} ₹/cart, {inr(gap.mean * YEARLY_CARTS)}/yr ({clear})")
        print(f"| {seed} | {_percent(analyse(rows, 0.45).break_even_margin)} | " + " | ".join(cells) + " |")


def sweep_table() -> None:
    profile = load_profile()
    print("| Tap an offer → | " + " | ".join(f"{c:.0%}" for c in CLICK_RATES) + " |")
    print("|---|" + "---|" * len(CLICK_RATES))
    for buy in BUY_RATES:
        cells = []
        for click in CLICK_RATES:
            behaviour = replace(profile.behaviour, click_discount_sensitive=click, buy_sensitive_discount=buy)
            rows = [r.exposure for r in generate(replace(profile, behaviour=behaviour), SWEEP_SESSIONS, seed=11).rows]
            cells.append(_percent(analyse(rows, 0.45).break_even_margin))
        print(f"| buy with it {buy:.0%} | " + " | ".join(cells) + " |")


if __name__ == "__main__":
    print(f"Seeds, {SESSIONS:,} sessions each, at 100,000 abandoned carts a month:\n")
    seeds_table()
    print(f"\nBreak-even margin as the discount assumptions change ({SWEEP_SESSIONS:,} sessions each, seed 11):\n")
    sweep_table()
