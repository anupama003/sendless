"""The merchant console: shows the decision, and stays private behind a tunnel."""

from __future__ import annotations

from fastapi.testclient import TestClient

from sendless.config import Settings
from sendless.flags import LocalFlags
from sendless.store import Store
from sendless.web import create_app
from tests.conftest import seed_exposure
from tests.test_verdict import carts


def client_with(tmp_path, token="", flags=None, rows=()):
    settings = Settings(db_path=tmp_path / "c.db", abandon_after_s=60, flags_mode="local", console_token=token)
    store = Store(settings.db_path)
    for row in rows:
        seed_exposure(store, row)
    return TestClient(create_app(settings, flags or LocalFlags(10), run_worker=False))


def test_console_shows_the_decision_and_live_settings(tmp_path):
    rows = (carts("holdout", 60, 5, 2, 900, source="sim:v2") + carts("reminder", 60, 9, 4, 900, source="sim:v2")
            + carts("discount", 60, 9, 4, 900, source="sim:v2"))
    page = client_with(tmp_path, rows=rows).get("/console", params={"source": "sim:v2"})
    assert page.status_code == 200
    assert "Keep the reminder." in page.text and "message_cost_whatsapp" in page.text and "₹0.8631" in page.text


def test_console_with_no_data_says_it_is_collecting(tmp_path):
    page = client_with(tmp_path).get("/console")
    assert "Collecting data." in page.text and "No abandoned carts" in page.text


def test_unknown_source_falls_back_to_simulated(tmp_path):
    assert client_with(tmp_path).get("/console", params={"source": "evil"}).status_code == 200


def test_console_is_closed_through_a_tunnel_without_the_token(tmp_path):
    client = client_with(tmp_path)
    assert client.get("/console", headers={"cf-connecting-ip": "1.2.3.4"}).status_code == 403


def test_console_token_opens_it_through_a_tunnel_and_is_remembered(tmp_path):
    client = client_with(tmp_path, token="s3cret")
    proxied = {"x-forwarded-for": "1.2.3.4"}
    assert client.get("/console", params={"token": "wrong"}, headers=proxied).status_code == 403
    assert client.get("/console", params={"token": "é"}, headers=proxied).status_code == 403
    first = client.get("/console", params={"token": "s3cret"}, headers=proxied, follow_redirects=False)
    assert first.status_code == 303 and "token" not in first.headers["location"]
    assert client.get("/console", headers=proxied).status_code == 200  # the cookie carries it now


def test_console_refuses_a_rebound_host_name(tmp_path):
    assert client_with(tmp_path).get("/console", headers={"host": "evil.example"}).status_code == 403


def test_flagsmith_outage_is_shown_not_fatal(tmp_path):
    class Down(LocalFlags):
        def config(self):
            raise ConnectionError("flagsmith unreachable")
    page = client_with(tmp_path, flags=Down(10)).get("/console")
    assert page.status_code == 200 and "reach Flagsmith: ConnectionError" in page.text
