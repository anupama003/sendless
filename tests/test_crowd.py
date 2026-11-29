"""The outside crowd: many kinds of simulated shoppers, reaching the shop the way people do."""

from __future__ import annotations

import random
from dataclasses import replace

import pytest

from sendless.config import Settings
from sendless.sim.crowd import arrival_offsets, draw_visitor, load_crowd, run_crowd
from sendless.sim.driver import local_server
from sendless.sim.model import load_population
from sendless.store import Store

POP = load_population()
CROWD = load_crowd()


def _write(tmp_path, text):
    path = tmp_path / "crowd.toml"
    path.write_text(text, encoding="utf-8")
    return path


MINIMAL = """
[timing]
arrivals_per_minute = 10
think_seconds = [1, 2]
return_after_seconds = [0, 5]
[[segment]]
name = "a"
share = {segment_share}
{override}
[[device]]
name = "phone"
share = 1.0
user_agent = "UA"
[[language]]
code = "en-IN"
share = 1.0
"""


def test_committed_crowd_has_several_kinds_of_shoppers_whose_shares_add_up():
    assert len(CROWD.segments) >= 4 and len(CROWD.devices) >= 4 and len(CROWD.languages) >= 4
    for group in (CROWD.segments, CROWD.devices, CROWD.languages):
        assert sum(item.share for item in group) == pytest.approx(1.0)


def test_shares_that_do_not_add_up_are_rejected(tmp_path):
    with pytest.raises(ValueError, match="add up to 1"):
        load_crowd(_write(tmp_path, MINIMAL.format(segment_share=0.5, override="")))


def test_a_segment_can_only_change_known_shopper_behaviour(tmp_path):
    with pytest.raises(ValueError, match="unknown"):
        load_crowd(_write(tmp_path, MINIMAL.format(segment_share=1.0, override="loves_cats = 0.9")))


def test_a_segment_override_out_of_range_is_rejected(tmp_path):
    with pytest.raises(ValueError, match="between 0 and 1"):
        load_crowd(_write(tmp_path, MINIMAL.format(segment_share=1.0, override="price_sensitive = 1.5")))


def test_a_visitor_gets_their_segments_behaviour_and_real_browser_headers():
    deal_hunters = replace(CROWD, segments=tuple(s for s in CROWD.segments if s.name == "deal hunter"))
    deal_hunters = replace(deal_hunters, segments=(replace(deal_hunters.segments[0], share=1.0),))
    visitor = draw_visitor(deal_hunters, POP, random.Random(1))
    assert visitor.segment == "deal hunter"
    assert visitor.population.price_sensitive == dict(deal_hunters.segments[0].overrides)["price_sensitive"]
    headers = dict(visitor.headers)
    assert headers["user-agent"].startswith("Mozilla/5.0") and headers["accept-language"]


def test_the_same_seed_draws_the_same_crowd():
    first = [draw_visitor(CROWD, POP, random.Random(f"7:{i}")) for i in range(20)]
    again = [draw_visitor(CROWD, POP, random.Random(f"7:{i}")) for i in range(20)]
    assert first == again
    assert len({v.segment for v in first}) > 1 and len({v.device for v in first}) > 1


def test_arrivals_are_spread_out_at_the_configured_rate():
    offsets = arrival_offsets(CROWD, 2000, random.Random(3))
    assert list(offsets) == sorted(offsets) and offsets[0] >= 0
    per_minute = len(offsets) / (offsets[-1] / 60)
    assert per_minute == pytest.approx(CROWD.arrivals_per_minute, rel=0.1)


def test_crowd_traffic_can_never_be_labelled_as_real_visitors():
    with pytest.raises(ValueError, match="sim:"):
        run_crowd("http://127.0.0.1:9", CROWD, POP, 1, abandon_after_s=1, source="real")


def test_the_crowd_shops_through_the_real_app_and_lands_in_every_arm(tmp_path):
    settings = Settings(db_path=tmp_path / "crowd.db", abandon_after_s=0.5, flags_mode="local")
    everyone_abandons = replace(CROWD, segments=tuple(
        replace(s, overrides=(*s.overrides, ("checkout_now", 0.0))) for s in CROWD.segments))
    with local_server(settings) as url:
        summary = run_crowd(url, everyone_abandons, POP, 30, abandon_after_s=0.5, concurrency=30, pace=0)
    assert summary.errors == 0 and summary.shoppers == 30
    assert sum(summary.segments.values()) == 30 and len(summary.devices) > 1
    exposures = Store(settings.db_path).all_exposures()
    assert len(exposures) == 30
    assert {e.arm for e in exposures} == {"holdout", "reminder", "discount"}
    assert {e.source for e in exposures} == {"sim:crowd"}


@pytest.mark.parametrize("label", ["sim:my crowd", "sim:crowd!", "sim:" + "x" * 40])
def test_a_label_the_shop_would_file_as_real_is_refused(label):
    with pytest.raises(ValueError, match="sim:"):
        run_crowd("http://127.0.0.1:9", CROWD, POP, 1, abandon_after_s=60, source=label)


def test_pauses_too_long_for_the_abandonment_window_are_refused():
    with pytest.raises(ValueError, match="abandon"):
        run_crowd("http://127.0.0.1:9", CROWD, POP, 1, abandon_after_s=2, pace=1)


def test_a_rate_can_be_set_per_run():
    offsets = arrival_offsets(replace(CROWD, arrivals_per_minute=6), 600, random.Random(5))
    assert len(offsets) / (offsets[-1] / 60) == pytest.approx(6, rel=0.15)
