"""The merchant's view: live results, the decision, and the Flagsmith settings behind it.

Open on this machine at /console. Through a tunnel or proxy it needs
SENDLESS_CONSOLE_TOKEN (?token=...), so visitors to the shop can't see it.
"""

from __future__ import annotations

import logging
import secrets
import threading
import time
from collections import OrderedDict
from collections.abc import Sequence
from dataclasses import dataclass

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, RedirectResponse, Response
from fastapi.templating import Jinja2Templates

from sendless.economics import MAX_MONTHLY_CARTS, MONTHS_PER_YEAR, analyse, inr, recommendation
from sendless.experiment import ARMS, CONTROL, DISCOUNT, EXPERIMENT_NAME, HOLDOUT, HYPOTHESIS
from sendless.flags import FlagConfig, Flags
from sendless.store import Exposure, Store
from sendless.verdict import MIN_CARTS_PER_ARM, WIN_THRESHOLD, Verdict, decide, select

logger = logging.getLogger(__name__)
SOURCES = (("sim:v2", "Simulated (calibrated)"), ("sim:crowd", "Simulated crowd (public link)"),
           ("sim:retail", "Retailer-scale dataset"), ("real", "Real visitors"), ("", "All traffic"))
DEFAULT_MARGIN = 0.45
DEFAULT_MONTHLY_CARTS = 100_000
_PROXY_HEADERS = ("x-forwarded-for", "forwarded", "cf-connecting-ip", "x-real-ip")
_LOOPBACK = frozenset({"127.0.0.1", "::1", "localhost", "testclient"})
_LOCAL_HOSTS = frozenset({"127.0.0.1", "localhost", "::1", "[::1]", "testserver"})  # blocks DNS rebinding
_COOKIE = "console"
_CACHE_SIZE = 8
RECENT_ROWS = 12


@dataclass(frozen=True)
class ActivityRow:
    arm: str
    channel: str
    cart_value: int
    outcome: str
    tone: str  # badge colour: good | info | warn | bad
    ago: str


def _ago(seconds: float) -> str:
    if seconds < 60:
        return f"{int(seconds)}s ago"
    if seconds < 3600:
        return f"{int(seconds // 60)}m ago"
    if seconds < 48 * 3600:
        return f"{int(seconds // 3600)}h ago"
    return f"{int(seconds // 86400)}d ago"


def _activity(e: Exposure, now: float) -> ActivityRow:
    if e.ordered_at:
        outcome, tone = f"Bought · ₹{e.revenue:,}", "good"
    elif e.opted_out_at:
        outcome, tone = "Opted out", "bad"
    elif e.returned_at:
        outcome, tone = "Came back", "info"
    else:
        outcome, tone = "No message, not back yet" if e.message is None else "Not back yet", "warn"
    channel = "none" if e.message is None else e.channel
    return ActivityRow(e.arm, channel, e.cart_value, outcome, tone, _ago(now - e.abandoned_at))


def _fingerprint(rows: Sequence[Exposure]) -> tuple:
    return (len(rows), sum(e.returned_at is not None for e in rows), sum(e.ordered_at is not None for e in rows),
            sum(e.opted_out_at is not None for e in rows))


def _matches(supplied: str, token: str) -> bool:
    return bool(token and supplied) and secrets.compare_digest(supplied.encode(), token.encode())


def allowed(request: Request, token: str) -> bool:
    """Loopback requests to a localhost address that didn't come through a proxy, or the console token."""
    if _matches(request.query_params.get("token", ""), token) or _matches(request.cookies.get(_COOKIE, ""), token):
        return True
    direct = not any(h in request.headers for h in _PROXY_HEADERS)
    local_host = (request.url.hostname or "") in _LOCAL_HOSTS
    return direct and local_host and request.client is not None and request.client.host in _LOOPBACK


def _margin_share(margin: float) -> float:
    """The form sends a percentage (45); someone typing a fraction (0.45) means the same thing."""
    if 0 < margin < 1:
        return margin
    if 1 <= margin < 100:
        return margin / 100
    return DEFAULT_MARGIN


def register_console(app: FastAPI, store: Store, flags: Flags, templates: Jinja2Templates, token: str) -> None:
    cache: OrderedDict[tuple, Verdict] = OrderedDict()
    lock = threading.Lock()

    def verdict_for(source: str, rows: Sequence[Exposure]) -> Verdict:
        key = (source, *_fingerprint(rows))
        with lock:
            cached = cache.get(key)
        if cached is not None:
            return cached
        verdict = decide(rows)  # the bootstrap takes a moment; recompute only when the data changed
        with lock:
            cache[key] = verdict
            while len(cache) > _CACHE_SIZE:
                cache.popitem(last=False)
        return verdict

    def live_config() -> tuple[FlagConfig | None, str]:
        try:
            return flags.config(), ""
        except Exception as exc:  # show the problem on the page instead of failing it
            logger.exception("Could not read Flagsmith config")
            return None, f"Couldn't reach Flagsmith: {type(exc).__name__}"

    def money_for(rows: Sequence[Exposure], margin: float, monthly: int, current: str) -> dict | None:
        try:
            econ = analyse(rows, margin)
        except ValueError:
            return None  # not enough carts in every arm yet
        yearly = monthly * MONTHS_PER_YEAR
        now = econ.arm(current)
        return {
            "econ": econ, "margin": margin, "monthly": monthly, "current": current, "yearly": yearly,
            "dashboard": inr(now.attributed * yearly), "dashboard_click": inr(now.attributed_click * yearly),
            "real_revenue": inr(now.net_vs_holdout.mean * yearly) if now.net_vs_holdout else inr(0),
            "real_profit": inr(now.profit_vs_holdout.mean * yearly) if now.profit_vs_holdout else inr(0),
            "break_even": econ.break_even_margin, "advice": recommendation(econ, current, yearly),
            "per_year": {a.arm: inr(a.profit_vs_holdout.mean * yearly) if a.profit_vs_holdout else "–"
                         for a in econ.arms},
        }

    @app.get("/console", response_class=HTMLResponse)
    def console(request: Request, source: str = "sim:v2", margin: float = DEFAULT_MARGIN * 100,
                monthly: int = DEFAULT_MONTHLY_CARTS, current: str = DISCOUNT) -> Response:
        if not allowed(request, token):
            return HTMLResponse("The console is only open on the machine running the shop.", status_code=403)
        source = source if source in dict(SOURCES) else "sim:v2"
        if _matches(request.query_params.get("token", ""), token):
            # Swap the secret in the URL for a cookie straight away, so it leaves the address bar and history.
            redirect = RedirectResponse(f"/console?source={source}", status_code=303)
            https = request.headers.get("x-forwarded-proto") == "https" or request.url.scheme == "https"
            redirect.set_cookie(_COOKIE, token, httponly=True, samesite="strict", secure=https, max_age=12 * 3600)
            return redirect
        rows = select(store.all_exposures(), source)
        verdict = verdict_for(source, rows)
        by_arm = {s.arm: s for s in verdict.arms}
        nudges = [by_arm[a] for a in ARMS if a != HOLDOUT]
        best_nudge = max(nudges, key=lambda s: s.net_per_cart)
        messaged = [e for e in rows if e.message]
        config, config_error = live_config()
        margin_share = _margin_share(margin)
        money = money_for(rows, margin_share, monthly if 0 < monthly <= MAX_MONTHLY_CARTS else DEFAULT_MONTHLY_CARTS,
                          current if current in ARMS else DISCOUNT)
        now = time.time()
        return templates.TemplateResponse(request, "console.html", {
            "sources": SOURCES, "source": source, "verdict": verdict, "arms": verdict.arms,
            "control": CONTROL, "holdout": by_arm[HOLDOUT], "best_nudge": best_nudge,
            "incremental": best_nudge.net_per_cart - by_arm[HOLDOUT].net_per_cart,
            "carts": len(rows), "came_back": sum(e.returned_at is not None for e in rows) / len(rows) if rows else 0,
            "opt_out": sum(e.opted_out_at is not None for e in messaged) / len(messaged) if messaged else 0,
            "max_net": max((s.net_per_cart for s in verdict.arms), default=0) or 1,
            "recent": [_activity(e, now) for e in sorted(rows, key=lambda e: -e.abandoned_at)[:RECENT_ROWS]],
            "config": config, "config_error": config_error, "min_carts": MIN_CARTS_PER_ARM,
            "win": WIN_THRESHOLD, "name": EXPERIMENT_NAME, "hypothesis": HYPOTHESIS,
            "money": money, "all_arms": ARMS,
        })
