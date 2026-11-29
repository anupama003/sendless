"""The storefront sends each experiment event from the shopper's own actions, exactly once."""

from __future__ import annotations

import time

from sendless.experiment import EVENT_OPTED_OUT, EVENT_ORDER, EVENT_RETURNED, EVENT_REVENUE
from sendless.nudges import nudge_abandoned_carts
from sendless.web import COOKIE, SOURCE_HEADER
from tests.conftest import FixedFlags


def abandon(client, products=("slipon",), opt_in=True, source=None):
    headers = {SOURCE_HEADER: source} if source else {}
    client.post("/start", data={"whatsapp_opt_in": "true"} if opt_in else {}, headers=headers)
    for product in products:
        client.post("/cart/add", data={"product_id": product})
    app = client.app
    nudge_abandoned_carts(app.state.store, app.state.flags, 60, now=time.time() + 120)
    return client.cookies[COOKIE]


def events(flags):
    return [(event, value) for _, event, value in flags.tracked]


def test_new_visitor_sees_the_welcome_form(make_client):
    page = make_client(FixedFlags("reminder")).get("/")
    assert "Start shopping" in page.text


def test_pages_need_a_shopper(make_client):
    client = make_client(FixedFlags("reminder"))
    for path in ("/cart", "/messages", "/messages/open"):
        assert "Start shopping" in client.get(path).text
    assert "Start shopping" in client.post("/checkout").text


def test_unknown_product_is_rejected(make_client):
    client = make_client(FixedFlags("reminder"))
    client.post("/start")
    assert client.post("/cart/add", data={"product_id": "nope"}).status_code == 404


def test_checkout_before_abandoning_sends_nothing(make_client):
    flags = FixedFlags("discount")
    client = make_client(flags)
    client.post("/start")
    client.post("/cart/add", data={"product_id": "slipon"})
    assert "You paid ₹1,990" in client.post("/checkout").text
    assert flags.tracked == ()


def test_traits_reach_flagsmith_and_source_is_recorded(make_client):
    flags = FixedFlags("reminder")
    client = make_client(flags)
    sid = abandon(client, products=("slipon", "court"), opt_in=False, source="sim:main")
    assert flags.last_traits == {"whatsapp_opt_in": False, "cart_value": 5480, "source": "sim:main"}
    assert client.app.state.store.get_exposure(sid).source == "sim:main"


def test_reminder_click_returns_and_orders_at_full_price(make_client):
    flags = FixedFlags("reminder")
    client = make_client(flags)
    abandon(client)
    inbox = client.get("/messages", params={"format": "json"}).json()
    assert inbox["cart"] == "abandoned"
    assert inbox["messages"][0]["offer_percent"] is None
    assert "₹1,990" in client.get("/messages/open").text
    client.get("/cart")  # a second visit is not a second return
    client.post("/checkout")
    assert events(flags) == [(EVENT_RETURNED, None), (EVENT_ORDER, None), (EVENT_REVENUE, 1990)]


def test_discount_applies_only_through_the_message_link(make_client):
    flags = FixedFlags("discount")
    client = make_client(flags)
    sid = abandon(client, products=("loafer",))
    assert "−₹" not in client.get("/cart").text  # came back on their own: no offer yet
    page = client.get("/messages/open")
    assert "−₹499" in page.text and "₹4,491" in page.text
    client.post("/checkout")
    assert events(flags)[-1] == (EVENT_REVENUE, 4491)
    assert client.app.state.store.get_exposure(sid).discount_given == 499


def test_holdout_gets_no_message_but_organic_return_counts(make_client):
    flags = FixedFlags("holdout")
    client = make_client(flags)
    abandon(client)
    assert client.get("/messages", params={"format": "json"}).json()["messages"] == []
    assert "No messages" in client.get("/messages").text
    client.get("/cart")
    assert events(flags) == [(EVENT_RETURNED, None)]


def test_opt_out_is_tracked_once(make_client):
    flags = FixedFlags("reminder", channel="email")
    client = make_client(flags)
    abandon(client)
    client.post("/messages/stop")
    page = client.post("/messages/stop")
    assert "unsubscribed" in page.text
    assert events(flags) == [(EVENT_OPTED_OUT, None)]


def test_kill_switch_keeps_cart_out_of_the_experiment(make_client):
    flags = FixedFlags("reminder", enabled=False)
    client = make_client(flags)
    sid = abandon(client)
    assert client.get("/messages", params={"format": "json"}).json()["cart"] == "failed"
    assert client.app.state.store.get_exposure(sid) is None


def test_home_shows_cart_count_and_message_link(make_client):
    client = make_client(FixedFlags("reminder"))
    abandon(client, products=("slipon", "brogue"))
    page = client.get("/").text
    assert 'id="bag-count">2</span>' in page and "You have a message" in page


def test_healthz(make_client):
    assert make_client(FixedFlags("reminder")).get("/healthz").json() == {"status": "ok", "flags": "local"}


def test_a_flagsmith_failure_does_not_break_the_page(make_client):
    class BrokenTracking(FixedFlags):
        def track(self, shopper_id, event, value=None):
            raise RuntimeError("events api down")
    client = make_client(BrokenTracking("reminder"))
    abandon(client)
    page = client.get("/cart")
    assert page.status_code == 200 and "₹1,990" in page.text


def test_whatsapp_message_renders_as_a_chat_with_a_stop_button(make_client):
    client = make_client(FixedFlags("discount", channel="whatsapp"))
    abandon(client)
    page = client.get("/messages").text
    assert "Business account" in page and "10% off" in page and "Stop promotions" in page


def test_message_dot_clears_once_the_link_is_opened(make_client):
    client = make_client(FixedFlags("reminder"))
    abandon(client)
    assert 'class="ping"' in client.get("/").text
    client.get("/messages/open")
    assert 'class="ping"' not in client.get("/").text
