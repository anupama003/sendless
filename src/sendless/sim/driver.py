"""Drive the real storefront over HTTP with simulated shoppers.

Shoppers click the same pages a person would, so every event comes from the
app's own code. Point it at a local server or at the public deployment.
"""

from __future__ import annotations

import logging
import random
import socket
import tempfile
import threading
import time
from collections import Counter
from collections.abc import Callable, Iterator, Sequence
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from dataclasses import dataclass, replace
from pathlib import Path

import httpx

from sendless.config import Settings
from sendless.flags import LocalFlags
from sendless.sim.model import SWEEPABLE, Message, Persona, Population, draw_persona, respond
from sendless.store import CART_ABANDONED, CART_FAILED, Store
from sendless.verdict import Verdict, decide
from sendless.web import SOURCE_HEADER, create_app

logger = logging.getLogger(__name__)
POLL_INTERVAL_S = 0.5
REQUEST_TIMEOUT_S = 15.0


class SimulationError(RuntimeError):
    """The app did not behave as a shopper expects (an error page, or the cart never got handled)."""


def _ok(response: httpx.Response) -> httpx.Response:
    if response.status_code >= 400:
        raise SimulationError(f"{response.request.method} {response.request.url.path} -> {response.status_code}")
    return response


def _wait_for_abandonment(client: httpx.Client, wait_s: float, poll_s: float) -> dict:
    deadline = time.monotonic() + wait_s
    while time.monotonic() < deadline:
        state = _ok(client.get("/messages", params={"format": "json"})).json()
        if state.get("cart") in (CART_ABANDONED, CART_FAILED):
            return state
        time.sleep(poll_s)
    raise SimulationError("the app never treated the idle cart as abandoned")


def _no_pause(step: str) -> None:
    """Default pacing: go straight to the next click."""


def visit(client: httpx.Client, persona: Persona, pop: Population, wait_s: float,
          pause: Callable[[str], None] = _no_pause, poll_s: float = POLL_INTERVAL_S) -> str:
    """One shopper's whole visit. Returns what happened, for the run summary.

    `pause(step)` runs before each click ("browse") and before acting on a message
    ("return"), so a caller can make shoppers take their time like people do.
    """
    _ok(client.get("/"))
    _ok(client.post("/start", data={"whatsapp_opt_in": "true"} if persona.whatsapp_opt_in else {}))
    for product_id in persona.products:
        pause("browse")
        _ok(client.post("/cart/add", data={"product_id": product_id}))
    pause("browse")
    _ok(client.get("/cart"))  # a look at the bag before paying or leaving (no exposure yet, so nothing is tracked)
    if persona.checkout_now:
        pause("browse")
        _ok(client.post("/checkout"))
        return "bought without abandoning"
    state = _wait_for_abandonment(client, wait_s, poll_s)
    if state["cart"] == CART_FAILED:
        return "not in experiment (kill switch or decision error)"
    inbox = state.get("messages") or []
    message = Message(inbox[0]["channel"], inbox[0]["offer_percent"]) if inbox else None
    response = respond(persona, message, pop)
    pause("return")
    if response.opted_out:
        _ok(client.post("/messages/stop"))
    if not response.returns:
        return "abandoned, never came back"
    _ok(client.get("/messages/open" if response.via_link else "/cart"))
    if not response.buys:
        return "came back, didn't buy"
    _ok(client.post("/checkout"))
    return "came back and bought"


@dataclass(frozen=True)
class RunSummary:
    shoppers: int
    outcomes: Counter
    errors: int


def simulate(base_url: str, pop: Population, shoppers: int, source: str, abandon_after_s: float,
             concurrency: int = 16, seed: int = 1) -> RunSummary:
    if shoppers < 1 or concurrency < 1:
        raise ValueError("shoppers and concurrency must be at least 1")
    wait_s = abandon_after_s + 30

    def one(index: int) -> str:
        persona = draw_persona(pop, random.Random(f"{seed}:{index}"))
        with httpx.Client(base_url=base_url, follow_redirects=True, timeout=REQUEST_TIMEOUT_S,
                          headers={SOURCE_HEADER: source}) as client:
            try:
                return visit(client, persona, pop, wait_s)
            except (httpx.HTTPError, SimulationError) as exc:
                logger.warning("Shopper %d failed: %s", index, exc)
                return "error"

    with ThreadPoolExecutor(max_workers=concurrency) as pool:
        outcomes = Counter(pool.map(one, range(shoppers)))
    return RunSummary(shoppers, outcomes, outcomes.get("error", 0))


def _free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


@contextmanager
def local_server(settings: Settings) -> Iterator[str]:
    """Run the real app in-process with local flags (nothing sent to Flagsmith). Yields its URL."""
    import uvicorn

    port = _free_port()
    app = create_app(settings, LocalFlags(settings.local_discount_percent))
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning"))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    deadline = time.monotonic() + 10
    while not server.started:
        if time.monotonic() > deadline or not thread.is_alive():
            raise SimulationError("the local server did not start")
        time.sleep(0.05)
    try:
        yield f"http://127.0.0.1:{port}"
    finally:
        server.should_exit = True
        thread.join(timeout=10)


@dataclass(frozen=True)
class SweepPoint:
    value: float
    verdict: Verdict
    summary: RunSummary


def sweep(pop: Population, param: str, values: Sequence[float], shoppers: int, concurrency: int = 32,
          abandon_after_s: float = 1.0, seed: int = 1) -> tuple[SweepPoint, ...]:
    """Re-run the whole experiment, through the real app, for each value of one population assumption."""
    if param not in SWEEPABLE:
        raise ValueError(f"can't sweep {param!r}; choose one of {', '.join(SWEEPABLE)}")
    points = []
    for share in values:
        varied = replace(pop, **{param: share})
        with tempfile.TemporaryDirectory(prefix="sendless-sweep-") as tmp:
            settings = Settings(db_path=Path(tmp) / "sweep.db", abandon_after_s=abandon_after_s, flags_mode="local")
            with local_server(settings) as url:
                summary = simulate(url, varied, shoppers, "sim:sweep", abandon_after_s, concurrency, seed)
            exposures = Store(settings.db_path).all_exposures()
        points.append(SweepPoint(share, decide(exposures), summary))
    return tuple(points)
