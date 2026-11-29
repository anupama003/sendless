from __future__ import annotations

from sendless.store import Exposure
from sendless.verdict import MIN_CARTS_PER_ARM, decide, render, select


def carts(arm: str, n: int, returned: int, orders: int, revenue: int, opted_out: int = 0, source: str = "sim:main"):
    rows = []
    for i in range(n):
        rows.append(Exposure(
            shopper_id=f"{arm}-{i}", arm=arm, channel="whatsapp", discount_percent=10, in_experiment=True,
            source=source, cart_value=1000, abandoned_at=float(i),
            returned_at=1.0 if i < returned else None, ordered_at=1.0 if i < orders else None,
            revenue=revenue if i < orders else None, discount_given=100 if arm == "discount" and i < orders else None,
            opted_out_at=1.0 if i < opted_out else None,
        ))
    return rows


def test_collecting_until_every_arm_has_enough_carts():
    verdict = decide(carts("reminder", MIN_CARTS_PER_ARM, 10, 5, 900) + carts("discount", 10, 5, 5, 900))
    assert verdict.decision == "COLLECTING" and "holdout" in verdict.reason


def test_clear_discount_win_switches():
    rows = carts("holdout", 200, 30, 10, 900) + carts("reminder", 200, 60, 30, 900) + carts("discount", 200, 90, 80, 900)
    verdict = decide(rows)
    assert (verdict.decision, verdict.arm) == ("SWITCH", "discount")
    assert verdict.p_more_returns["holdout"] < 0.05


def test_similar_arms_keep_the_reminder():
    rows = carts("holdout", 200, 30, 20, 900) + carts("reminder", 200, 60, 40, 900) + carts("discount", 200, 62, 42, 880)
    verdict = decide(rows)
    assert (verdict.decision, verdict.arm) == ("KEEP", "reminder")


def test_opt_out_guardrail_holds_a_revenue_winner():
    rows = (carts("holdout", 200, 30, 10, 900) + carts("reminder", 200, 60, 30, 900, opted_out=2)
            + carts("discount", 200, 90, 80, 900, opted_out=30))
    verdict = decide(rows)
    assert verdict.decision == "KEEP" and "Held for opt-outs: discount" in verdict.reason


def test_select_filters_source_and_rows_outside_the_experiment():
    rows = carts("reminder", 3, 0, 0, 0, source="real") + carts("holdout", 2, 0, 0, 0, source="sim:main")
    rolled_out = [Exposure(**{**vars(rows[0]), "shopper_id": "x", "in_experiment": False})]
    assert len(select(rows + rolled_out)) == 5
    assert {e.source for e in select(rows, "real")} == {"real"}


def test_render_shows_every_arm_and_the_decision():
    text = render(decide(carts("holdout", 60, 5, 2, 900) + carts("reminder", 60, 9, 4, 900)
                         + carts("discount", 60, 9, 4, 900)))
    assert all(arm in text for arm in ("holdout", "reminder", "discount")) and "KEEP" in text


def test_net_revenue_subtracts_messaging_cost():
    from sendless.verdict import net_revenue
    row = carts("reminder", 1, 1, 1, 900)[0]
    assert net_revenue(Exposure(**{**vars(row), "message_cost": 0.86})) == 900 - 0.86


def test_messaging_cost_can_hand_the_win_to_sending_nothing():
    free = carts("holdout", 200, 30, 20, 100)
    costly = [Exposure(**{**vars(e), "message_cost": 50.0}) for e in carts("reminder", 200, 30, 20, 100)
              + carts("discount", 200, 30, 20, 100)]
    verdict = decide(free + costly)
    assert (verdict.decision, verdict.arm) == ("SWITCH", "holdout")


def test_power_analysis_says_how_many_carts_a_real_test_needs():
    from sendless.verdict import carts_needed
    assert carts_needed([0.0, 10.0] * 50, [0.0, 10.0] * 50) is None
    small_gap = carts_needed([0, 100] * 50, [0, 110] * 50)
    big_gap = carts_needed([0, 100] * 50, [0, 300] * 50)
    assert small_gap > big_gap > 0
    assert carts_needed([1.0], [2.0]) is None


def test_a_large_experiment_is_decided_quickly_and_the_same_way_as_a_small_one():
    import time as _time

    from sendless.verdict import LARGE_SAMPLE
    rows = []
    for arm, buy_every in (("holdout", 20), ("reminder", 12), ("discount", 11)):
        for i in range(LARGE_SAMPLE * 3):
            bought = i % buy_every == 0
            rows.append(Exposure(f"{arm}-{i}", arm, "email", 10, True, "sim:big", 1500, 0.0,
                                 ordered_at=1.0 if bought else None, revenue=1500 if bought else None))
    started = _time.monotonic()
    verdict = decide(rows)
    assert _time.monotonic() - started < 5
    assert verdict.p_more_net["holdout"] < 0.01


def test_a_large_but_mostly_zero_arm_stays_on_the_bootstrap():
    import random as _random

    from sendless.verdict import LARGE_SAMPLE, MIN_NONZERO_FOR_NORMAL, _mean_draws
    values = [0.0] * (LARGE_SAMPLE + 10) + [5000.0] * (MIN_NONZERO_FOR_NORMAL - 1)
    draws = _mean_draws(values, _random.Random(1))
    assert min(draws) >= 0  # a normal around a skewed mean could go negative; the bootstrap can't
