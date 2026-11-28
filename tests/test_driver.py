"""End to end: simulated shoppers drive the real app over HTTP."""

from __future__ import annotations

from dataclasses import replace

import pytest

from sendless.config import Settings
from sendless.sim.driver import local_server, simulate, sweep
from sendless.sim.model import load_population
from sendless.store import Store

POP = load_population()


def test_simulated_shoppers_create_experiment_rows_in_every_arm(tmp_path):
    settings = Settings(db_path=tmp_path / "e2e.db", abandon_after_s=0.5, flags_mode="local")
    with local_server(settings) as url:
        summary = simulate(url, replace(POP, checkout_now=0.0), 30, "sim:test", 0.5, concurrency=15)
    assert summary.errors == 0 and summary.shoppers == 30
    exposures = Store(settings.db_path).all_exposures()
    assert len(exposures) == 30
    assert {e.arm for e in exposures} == {"holdout", "reminder", "discount"}
    assert {e.source for e in exposures} == {"sim:test"}
    assert all(e.message is None for e in exposures if e.arm == "holdout")


def test_sweep_returns_one_point_per_share():
    points = sweep(POP, "price_sensitive", [0.2, 0.6], shoppers=12, concurrency=12, abandon_after_s=0.5)
    assert [p.value for p in points] == [0.2, 0.6]
    assert all(p.verdict.decision == "COLLECTING" for p in points)


def test_simulate_validates_its_arguments():
    with pytest.raises(ValueError):
        simulate("http://127.0.0.1:9", POP, 0, "sim", 1.0)


def test_unreachable_app_counts_as_errors():
    summary = simulate("http://127.0.0.1:9", POP, 2, "sim", 0.1, concurrency=2)
    assert summary.errors == 2


def test_sweep_rejects_an_unknown_parameter():
    with pytest.raises(ValueError, match="can't sweep"):
        sweep(POP, "max_items", [1.0], shoppers=1)
