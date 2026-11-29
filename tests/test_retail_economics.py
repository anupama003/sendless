"""The retailer-scale dataset and the money report built on it."""

from __future__ import annotations

import csv

import pytest

from sendless.economics import analyse, gross_profit, recommendation, render
from sendless.experiment import ARMS
from sendless.sim.retail import calibration, generate, load_profile, write_csv, write_db
from sendless.store import Exposure, Store
from sendless.verdict import decide

PROFILE = load_profile()
DATA = generate(PROFILE, 30_000, seed=3)
ROWS = [r.exposure for r in DATA.rows]


def test_the_committed_profile_reproduces_the_published_benchmarks():
    # Arrange: 30,000 sessions is small enough for a test and large enough to be within a few points.
    for check in calibration(PROFILE, DATA):
        # Assert
        assert check.achieved == pytest.approx(check.target, rel=0.25), check.name


def test_about_seven_in_ten_carts_are_abandoned_and_every_arm_gets_its_share():
    assert 0.70 < len(DATA.rows) / DATA.sessions < 0.80
    counts = {arm: sum(e.arm == arm for e in ROWS) for arm in ARMS}
    assert min(counts.values()) > 0.3 * len(ROWS)


def test_the_same_seed_gives_the_same_dataset():
    assert generate(PROFILE, 500, seed=9) == generate(PROFILE, 500, seed=9)


def test_weights_set_a_small_holdout():
    rows = generate(PROFILE, 20_000, seed=4, weights=(10, 45, 45)).rows
    assert sum(r.exposure.arm == "holdout" for r in rows) / len(rows) == pytest.approx(0.10, abs=0.02)


def test_bad_weights_are_refused():
    with pytest.raises(ValueError, match="weights"):
        generate(PROFILE, 10, weights=(1, 1))


def test_only_shoppers_who_tapped_the_discount_message_get_the_discount():
    for e in ROWS:
        if e.discount_given:
            assert e.arm == "discount" and e.clicked_at is not None and e.revenue == e.cart_value - e.discount_given
    assert all(e.message_cost == 0 for e in ROWS if e.arm == "holdout")


def test_the_dataset_is_readable_by_the_verdict_and_written_once(tmp_path):
    db = tmp_path / "retail.db"
    write_db(DATA, db)
    stored = Store(db).all_exposures()
    assert len(stored) == len(ROWS) and {e.source for e in stored} == {"sim:retail"}
    assert decide(stored).decision in ("KEEP", "SWITCH")
    with pytest.raises(ValueError, match="already exists"):
        write_db(DATA, db)


def test_the_csv_has_one_line_per_abandoned_cart_with_device_and_reason(tmp_path):
    path = tmp_path / "retail.csv"
    write_csv(DATA, path)
    with path.open(encoding="utf-8") as handle:
        lines = list(csv.DictReader(handle))
    assert len(lines) == len(ROWS)
    assert {"device", "reason", "paid", "message_cost"} <= set(lines[0])


def _cart(arm, ordered, value=1000, paid=None, cost=0.0, discount=0):
    return Exposure(f"{arm}-{id(object())}", arm, "email", 10, True, "sim:t", value, 0.0,
                    ordered_at=1.0 if ordered else None, revenue=(paid if paid is not None else value) if ordered else None,
                    discount_given=discount if ordered else None, message_cost=cost)


def test_gross_profit_takes_off_the_goods_the_discount_and_the_message():
    assert gross_profit(_cart("discount", True, value=1000, paid=900, cost=0.86, discount=100), 0.4) == \
        pytest.approx(900 - 600 - 0.86)
    assert gross_profit(_cart("reminder", False, cost=0.86), 0.4) == pytest.approx(-0.86)


def test_a_discount_that_wins_on_revenue_can_lose_on_profit_at_a_thin_margin():
    n = 10_000  # large enough that the extra goods the discount sells are clearly above zero
    rows = ([_cart("holdout", i < 2 * n // 100) for i in range(n)] +
            [_cart("reminder", i < 4 * n // 100, cost=0.86) for i in range(n)] +
            [_cart("discount", i < 5 * n // 100, paid=900, cost=0.86, discount=100) for i in range(n)])
    thin = analyse(rows, 0.20)
    assert thin.arm("discount").net > thin.arm("reminder").net
    assert thin.arm("discount").profit < thin.arm("reminder").profit
    # per cart: net gap = 45 - 40 = 5; extra goods sold = 50 - 40 = 10; break-even = 1 - 5/10
    assert thin.break_even_margin.mean == pytest.approx(0.5)
    assert thin.break_even_margin.low <= 0.5 <= thin.break_even_margin.high


def test_the_report_scales_to_a_year_and_never_switches_inside_the_noise():
    econ = analyse(ROWS, 0.45)
    text = render(econ, 100_000, "discount")
    assert "1,200,000 a year" in text and "dashboard credits" in text
    best = econ.best_by_profit().arm
    if best != "discount" and econ.profit_gaps[(best, "discount")].low <= 0:
        assert "within the noise" in recommendation(econ, "discount", 1_200_000)


def test_bad_inputs_are_refused():
    with pytest.raises(ValueError, match="margin"):
        analyse(ROWS, 1.5)
    with pytest.raises(ValueError, match="current"):
        render(analyse(ROWS, 0.45), 10, "coupon")


def test_an_absurd_volume_is_refused_not_overflowed():
    with pytest.raises(ValueError, match="monthly"):
        render(analyse(ROWS, 0.45), 10**400, "discount")


def test_a_click_only_dashboard_credits_less_than_an_every_order_dashboard():
    reminder = analyse(ROWS, 0.45).arm("reminder")
    assert 0 < reminder.attributed_click < reminder.attributed


def test_no_break_even_is_claimed_when_the_discount_does_not_clearly_sell_more():
    rows = ([_cart("holdout", i < 2) for i in range(100)] + [_cart("reminder", i < 4, cost=0.86) for i in range(100)] +
            [_cart("discount", i < 4, paid=900, cost=0.86, discount=100) for i in range(100)])
    assert analyse(rows, 0.45).break_even_margin is None
