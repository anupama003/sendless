"""The storefront. Every experiment event is sent from here, by the app's own code paths,
so real shoppers and simulated shoppers produce exactly the same events."""

from __future__ import annotations

import logging
import re
import time
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, Form, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse, Response
from fastapi.templating import Jinja2Templates

from sendless.catalog import PRODUCTS, cart_lines, cart_total, discount_amount
from sendless.config import Settings
from sendless.console import register_console
from sendless.experiment import DISCOUNT, EVENT_OPTED_OUT, EVENT_ORDER, EVENT_RETURNED, EVENT_REVENUE
from sendless.flags import Flags, build_flags
from sendless.nudges import AbandonmentWorker
from sendless.store import Exposure, Shopper, Store

logger = logging.getLogger(__name__)
COOKIE = "sid"
SOURCE_HEADER = "x-traffic-source"  # the simulator sets it; real visitors don't
_SHOPPER_ID = re.compile(r"^s-[0-9a-f]{32}$")
_SOURCE = re.compile(r"^[a-z0-9:_.-]{1,40}$")
_TEMPLATES = Jinja2Templates(directory=Path(__file__).parent / "templates")
TILES = (  # product tile backgrounds, cycled across the catalogue
    "linear-gradient(135deg,#ff9a62,#e5487a)", "linear-gradient(135deg,#5ee7df,#4a7bd0)",
    "linear-gradient(135deg,#a18cd1,#6a5ae0)", "linear-gradient(135deg,#f6d365,#e0883b)",
    "linear-gradient(135deg,#84e0a6,#2f9e6e)", "linear-gradient(135deg,#9aa5b8,#4a5568)",
)


def traffic_source(header: str | None) -> str:
    """The label a shopper is filed under: the simulator's header if it is well formed, otherwise 'real'."""
    value = (header or "real").strip().lower()
    return value if _SOURCE.match(value) else "real"


def _source(request: Request) -> str:
    return traffic_source(request.headers.get(SOURCE_HEADER))


def _discount_unlocked(exposure: Exposure | None) -> bool:
    return bool(exposure and exposure.arm == DISCOUNT and exposure.clicked_at and not exposure.ordered_at)


def create_app(settings: Settings, flags: Flags | None = None, run_worker: bool = True) -> FastAPI:
    store = Store(settings.db_path)
    store.release_undecided()
    flags = flags or build_flags(settings)

    def track(shopper_id: str, event: str, value: float | None = None) -> None:
        try:
            flags.track(shopper_id, event, value)
        except Exception:  # the shopper's page must still load; the row in SQLite keeps the outcome
            logger.exception("Could not send %s for %s to Flagsmith", event, shopper_id)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        worker = AbandonmentWorker(store, flags, settings.abandon_after_s)
        if run_worker:
            worker.start()
        try:
            yield
        finally:
            if run_worker:
                worker.stop()
            flags.close()

    app = FastAPI(title="SendLess", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.state.store, app.state.flags = store, flags

    def shopper_of(request: Request) -> Shopper | None:
        sid = request.cookies.get(COOKIE, "")
        return store.get_shopper(sid) if _SHOPPER_ID.match(sid) else None

    def page(request: Request, template: str, shopper: Shopper | None, context: dict) -> Response:
        """Render a store page with the header's bag count and message dot."""
        nav: dict = {"cart_count": 0, "has_message": False}
        if shopper:
            exposure = store.get_exposure(shopper.id)
            nav = {"cart_count": sum(q for _, q in store.cart_items(shopper.id)),
                   "has_message": bool(exposure and exposure.message and not exposure.clicked_at)}
        return _TEMPLATES.TemplateResponse(request, template, {**nav, "shopper": shopper, **context})

    def home_redirect() -> RedirectResponse:
        return RedirectResponse("/", status_code=303)

    @app.get("/", response_class=HTMLResponse)
    def home(request: Request) -> Response:
        shopper = shopper_of(request)
        return page(request, "home.html", shopper, {"products": tuple(PRODUCTS.values()), "tiles": TILES})

    @app.post("/start")
    def start(request: Request, whatsapp_opt_in: Annotated[bool, Form()] = False) -> Response:
        shopper = Shopper(f"s-{uuid.uuid4().hex}", _source(request), whatsapp_opt_in)
        store.create_shopper(shopper, time.time())
        response = home_redirect()
        response.set_cookie(COOKIE, shopper.id, max_age=30 * 24 * 3600, httponly=True, samesite="lax")
        return response

    @app.post("/cart/add")
    def add_to_cart(request: Request, product_id: Annotated[str, Form()]) -> Response:
        shopper = shopper_of(request)
        if shopper is None:
            return home_redirect()
        if product_id not in PRODUCTS:
            return JSONResponse({"error": "unknown product"}, status_code=404)
        store.add_item(shopper.id, product_id, time.time())
        return home_redirect()

    @app.get("/cart", response_class=HTMLResponse)
    def cart(request: Request) -> Response:
        shopper = shopper_of(request)
        if shopper is None:
            return home_redirect()
        exposure = store.get_exposure(shopper.id)
        if exposure and store.set_once(shopper.id, "returned_at", time.time()):
            track(shopper.id, EVENT_RETURNED)
            exposure = store.get_exposure(shopper.id)
        lines = cart_lines(store.cart_items(shopper.id))
        total = cart_total(lines)
        discount = discount_amount(total, exposure.discount_percent) if _discount_unlocked(exposure) else 0
        return page(request, "cart.html", shopper, {
            "lines": lines, "total": total, "discount": discount, "pay": total - discount,
            "percent": exposure.discount_percent if exposure else 0,
        })

    @app.post("/checkout")
    def checkout(request: Request) -> Response:
        shopper = shopper_of(request)
        if shopper is None:
            return home_redirect()
        lines = cart_lines(store.cart_items(shopper.id))
        if not lines:
            return RedirectResponse("/cart", status_code=303)
        exposure = store.get_exposure(shopper.id)
        total = cart_total(lines)
        discount = discount_amount(total, exposure.discount_percent) if _discount_unlocked(exposure) else 0
        paid = total - discount
        now = time.time()
        store.clear_cart(shopper.id)
        if exposure and store.record_order(shopper.id, paid, discount, now):
            track(shopper.id, EVENT_ORDER)
            track(shopper.id, EVENT_REVENUE, paid)
        return page(request, "done.html", shopper, {"paid": paid, "discount": discount})

    @app.get("/messages")
    def messages(request: Request, format: str = "html") -> Response:
        shopper = shopper_of(request)
        if shopper is None:
            return home_redirect()
        exposure = store.get_exposure(shopper.id)
        inbox = [] if not (exposure and exposure.message) else [{
            "text": exposure.message, "channel": exposure.channel,
            "offer_percent": exposure.discount_percent if exposure.arm == DISCOUNT else None,
            "opted_out": exposure.opted_out_at is not None,
        }]
        if format == "json":
            return JSONResponse({"cart": store.cart_status(shopper.id), "messages": inbox})
        return page(request, "messages.html", shopper, {"inbox": inbox})

    @app.get("/messages/open")
    def open_message(request: Request) -> Response:
        shopper = shopper_of(request)
        if shopper is None:
            return home_redirect()
        exposure = store.get_exposure(shopper.id)
        if exposure and exposure.message:
            store.set_once(shopper.id, "clicked_at", time.time())
        return RedirectResponse("/cart", status_code=303)

    @app.post("/messages/stop")
    def stop_messages(request: Request) -> Response:
        shopper = shopper_of(request)
        if shopper is None:
            return home_redirect()
        exposure = store.get_exposure(shopper.id)
        if exposure and exposure.message and store.set_once(shopper.id, "opted_out_at", time.time()):
            track(shopper.id, EVENT_OPTED_OUT)
        return RedirectResponse("/messages", status_code=303)

    register_console(app, store, flags, _TEMPLATES, settings.console_token)

    @app.get("/healthz")
    def healthz() -> dict[str, str]:
        return {"status": "ok", "flags": settings.flags_mode}

    return app


def app_from_env() -> FastAPI:
    """Entry point for `uvicorn --factory sendless.web:app_from_env`."""
    from sendless.config import load_dotenv

    load_dotenv()
    return create_app(Settings.from_env())
