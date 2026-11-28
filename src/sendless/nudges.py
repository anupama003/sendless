"""Find abandoned carts, ask Flagsmith which nudge each gets, and deliver it."""

from __future__ import annotations

import logging
import threading
import time
from collections.abc import Callable

from sendless.catalog import cart_lines, cart_total
from sendless.experiment import DISCOUNT, HOLDOUT, REMINDER
from sendless.flags import Flags
from sendless.store import Exposure, Store

logger = logging.getLogger(__name__)
SCAN_INTERVAL_S = 1.0


def compose_message(arm: str, discount_percent: int) -> str | None:
    if arm == HOLDOUT:
        return None
    if arm == REMINDER:
        return "You left something in your cart. It's saved for you, tap to pick up where you left off."
    if arm == DISCOUNT:
        return (f"You left something in your cart. Here's {discount_percent}% off if you finish your order today, "
                "tap to apply it.")
    raise ValueError(f"unknown arm {arm!r}")


def nudge_abandoned_carts(store: Store, flags: Flags, abandon_after_s: float, now: float) -> int:
    """Handle every cart idle longer than `abandon_after_s`. Returns how many entered the experiment."""
    entered = 0
    for shopper_id in store.claim_idle_carts(now - abandon_after_s):
        try:
            entered += _nudge(store, flags, shopper_id, now)
        except Exception:  # one bad decision must not stop the others; try this cart again later
            logger.exception("Could not decide the nudge for %s; retrying after another window", shopper_id)
            store.retry_later(shopper_id, now)
    return entered


def _nudge(store: Store, flags: Flags, shopper_id: str, now: float) -> int:
    shopper = store.get_shopper(shopper_id)
    if shopper is None:
        raise LookupError(f"cart without a shopper: {shopper_id}")
    value = cart_total(cart_lines(store.cart_items(shopper_id)))
    traits = {"whatsapp_opt_in": shopper.whatsapp_opt_in, "cart_value": value, "source": shopper.source}
    plan = flags.plan(shopper_id, traits)
    if plan is None:  # kill switch is off: no message, and the cart stays out of the experiment
        logger.info("Nudges are switched off; %s gets nothing", shopper_id)
        store.mark_cart_failed(shopper_id)
        return 0
    saved = store.record_exposure(Exposure(
        shopper_id=shopper_id, arm=plan.arm, channel=plan.channel, discount_percent=plan.discount_percent,
        in_experiment=plan.in_experiment, source=shopper.source, cart_value=value, abandoned_at=now,
        message=compose_message(plan.arm, plan.discount_percent),
    ))
    if not saved:
        logger.info("%s bought while their nudge was being decided; not counted", shopper_id)
    return int(saved)


class AbandonmentWorker:
    """Scans for abandoned carts once a second in a background thread."""

    def __init__(self, store: Store, flags: Flags, abandon_after_s: float,
                 clock: Callable[[], float] = time.time) -> None:
        self._args = (store, flags, abandon_after_s)
        self._clock = clock
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._loop, name="abandonment-worker", daemon=True)

    def start(self) -> None:
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        self._thread.join(timeout=10)

    def _loop(self) -> None:
        while not self._stop.wait(SCAN_INTERVAL_S):
            try:
                nudge_abandoned_carts(*self._args, now=self._clock())
            except Exception:
                logger.exception("Abandonment scan failed; retrying next tick")
