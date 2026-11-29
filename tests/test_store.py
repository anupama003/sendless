from __future__ import annotations

import pytest

from sendless.store import CART_ABANDONED, CART_DECIDING, CART_FAILED, Exposure, Shopper, Store
from tests.conftest import seed_exposure


def exposure(shopper_id: str = "s1", **changes) -> Exposure:
    base = {"shopper_id": shopper_id, "arm": "reminder", "channel": "email", "discount_percent": 10,
                "in_experiment": True, "source": "real", "cart_value": 899, "abandoned_at": 100.0, "message": "hi"}
    return Exposure(**{**base, **changes})


@pytest.fixture
def store(tmp_path) -> Store:
    db = Store(tmp_path / "s.db")
    db.create_shopper(Shopper("s1", "real", True), now=0)
    return db


def test_cart_items_accumulate_quantity(store):
    store.add_item("s1", "slipon", now=1)
    store.add_item("s1", "slipon", now=2)
    store.add_item("s1", "court", now=3)
    assert store.cart_items("s1") == (("court", 1), ("slipon", 2))


def test_only_idle_carts_are_claimed_and_only_once(store):
    store.add_item("s1", "slipon", now=10)
    assert store.claim_idle_carts(idle_before=5) == ()
    assert store.claim_idle_carts(idle_before=20) == ("s1",)
    assert store.cart_status("s1") == CART_DECIDING
    assert store.claim_idle_carts(idle_before=20) == ()


def test_cart_counts_as_abandoned_only_once_the_exposure_is_saved(store):
    store.add_item("s1", "slipon", now=10)
    store.claim_idle_carts(idle_before=20)
    assert store.record_exposure(exposure()) is True
    assert store.cart_status("s1") == CART_ABANDONED
    assert store.get_exposure("s1") == exposure()


def test_shopper_with_an_exposure_is_never_claimed_again(store):
    seed_exposure(store, exposure())
    store.clear_cart("s1")
    store.add_item("s1", "slipon", now=10)
    assert store.claim_idle_carts(idle_before=100) == ()


def test_set_once_stamps_first_time_only(store):
    seed_exposure(store, exposure())
    assert store.set_once("s1", "returned_at", 5.0) is True
    assert store.set_once("s1", "returned_at", 9.0) is False
    assert store.get_exposure("s1").returned_at == 5.0


def test_set_once_rejects_other_columns(store):
    with pytest.raises(ValueError):
        store.set_once("s1", "revenue; DROP TABLE exposures", 1.0)


def test_order_is_recorded_once(store):
    seed_exposure(store, exposure())
    assert store.record_order("s1", revenue=800, discount_given=99, now=7) is True
    assert store.record_order("s1", revenue=5, discount_given=0, now=8) is False
    saved = store.get_exposure("s1")
    assert (saved.revenue, saved.discount_given, saved.ordered_at) == (800, 99, 7)


def test_failed_and_cleared_carts(store):
    store.add_item("s1", "slipon", now=1)
    store.mark_cart_failed("s1")
    assert store.cart_status("s1") == CART_FAILED
    store.clear_cart("s1")
    assert store.cart_status("s1") is None and store.cart_items("s1") == ()


def test_unknown_shopper_is_none(store):
    assert store.get_shopper("nobody") is None
    assert store.get_exposure("nobody") is None


def test_no_exposure_when_the_shopper_bought_during_the_decision(store):
    store.add_item("s1", "slipon", now=1)
    store.claim_idle_carts(idle_before=5)
    store.clear_cart("s1")  # checkout happened while Flagsmith was answering
    assert store.record_exposure(exposure()) is False
    assert store.get_exposure("s1") is None


def test_retry_later_and_restart_release_claimed_carts(store):
    store.add_item("s1", "slipon", now=1)
    store.claim_idle_carts(idle_before=5)
    store.retry_later("s1", now=50)
    assert store.cart_status("s1") == "open"
    assert store.claim_idle_carts(idle_before=40) == ()  # waits a whole new window
    assert store.claim_idle_carts(idle_before=60) == ("s1",)
    assert store.release_undecided() == 1 and store.cart_status("s1") == "open"


def test_old_databases_gain_the_message_cost_column(tmp_path):
    import sqlite3
    path = tmp_path / "old.db"
    db = sqlite3.connect(path)
    db.execute("CREATE TABLE exposures (shopper_id TEXT PRIMARY KEY, arm TEXT NOT NULL, channel TEXT NOT NULL, "
               "discount_percent INTEGER NOT NULL, in_experiment INTEGER NOT NULL, source TEXT NOT NULL, "
               "cart_value INTEGER NOT NULL, abandoned_at REAL NOT NULL, message TEXT, clicked_at REAL, "
               "opted_out_at REAL, returned_at REAL, ordered_at REAL, revenue INTEGER, discount_given INTEGER)")
    db.execute("INSERT INTO exposures (shopper_id, arm, channel, discount_percent, in_experiment, source, cart_value,"
               " abandoned_at) VALUES ('s9', 'holdout', 'email', 10, 1, 'real', 499, 1.0)")
    db.execute("INSERT INTO exposures (shopper_id, arm, channel, discount_percent, in_experiment, source, cart_value,"
               " abandoned_at, message) VALUES ('s8', 'reminder', 'whatsapp', 10, 1, 'real', 499, 1.0, 'hi')")
    db.commit()
    db.close()
    upgraded = Store(path)
    assert upgraded.get_exposure("s9").message_cost == 0.0
    assert upgraded.get_exposure("s8").message_cost == 0.8631  # earlier WhatsApp messages get the published rate
    assert Store(path).get_exposure("s8").message_cost == 0.8631  # opening it again changes nothing
