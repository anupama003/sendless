from __future__ import annotations

import pytest

from sendless.flags import LocalFlags
from sendless.nudges import AbandonmentWorker, compose_message, nudge_abandoned_carts
from sendless.store import Shopper, Store


class ExplodingFlags(LocalFlags):
    def plan(self, shopper_id, traits):
        raise RuntimeError("flagsmith is down")


def test_messages_per_arm():
    assert compose_message("holdout", 10) is None
    assert "15% off" in compose_message("discount", 15)
    assert "% off" not in compose_message("reminder", 10)
    with pytest.raises(ValueError):
        compose_message("free_gift", 10)


def test_a_failed_decision_is_retried_later(tmp_path):
    store = Store(tmp_path / "s.db")
    store.create_shopper(Shopper("s1", "real", True), now=0)
    store.add_item("s1", "slipon", now=0)
    assert nudge_abandoned_carts(store, ExplodingFlags(10), 60, now=100) == 0
    assert store.cart_status("s1") == "open"  # tried again after another abandonment window
    assert nudge_abandoned_carts(store, LocalFlags(10), 60, now=200) == 1


def test_cart_value_is_saved_on_the_exposure(tmp_path):
    store = Store(tmp_path / "s.db")
    store.create_shopper(Shopper("s1", "real", False), now=0)
    store.add_item("s1", "loafer", now=0)
    assert nudge_abandoned_carts(store, LocalFlags(10), 60, now=100) == 1
    assert store.get_exposure("s1").cart_value == 4990


def test_worker_thread_starts_and_stops(tmp_path):
    store = Store(tmp_path / "s.db")
    store.create_shopper(Shopper("s1", "real", True), now=0)
    store.add_item("s1", "slipon", now=0)
    worker = AbandonmentWorker(store, LocalFlags(10), 60, clock=lambda: 1000.0)
    worker.start()
    import time
    deadline = time.monotonic() + 5
    while store.get_exposure("s1") is None and time.monotonic() < deadline:
        time.sleep(0.1)
    worker.stop()
    assert store.get_exposure("s1") is not None


def test_a_whatsapp_nudge_records_and_reports_its_cost(tmp_path):
    store = Store(tmp_path / "s.db")
    store.create_shopper(Shopper("s1", "real", True), now=0)
    store.add_item("s1", "slipon", now=0)
    flags = PinnedFlags("reminder")
    nudge_abandoned_carts(store, flags, 60, now=100)
    assert store.get_exposure("s1").message_cost == 0.8631
    assert flags.tracked == (("s1", "message_cost", 0.8631),)


def test_holdout_costs_nothing(tmp_path):
    store = Store(tmp_path / "s.db")
    store.create_shopper(Shopper("s1", "real", True), now=0)
    store.add_item("s1", "slipon", now=0)
    flags = PinnedFlags("holdout")
    nudge_abandoned_carts(store, flags, 60, now=100)
    assert store.get_exposure("s1").message_cost == 0.0 and flags.tracked == ()


class PinnedFlags(LocalFlags):
    def __init__(self, arm):
        super().__init__(10)
        self._arm = arm

    def plan(self, shopper_id, traits):
        from dataclasses import replace
        return replace(super().plan(shopper_id, traits), arm=self._arm)
