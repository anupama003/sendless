"""SQLite storage: shoppers, carts, and one experiment row per abandoned cart.

An `exposures` row is the experiment's unit: a shopper whose cart sat idle long
enough to count as abandoned, the arm Flagsmith gave them, and what happened next.
"""

from __future__ import annotations

import sqlite3
import threading
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

from sendless.experiment import DEFAULT_WHATSAPP_COST_INR

_SCHEMA = """
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS shoppers (
    id TEXT PRIMARY KEY, source TEXT NOT NULL, whatsapp_opt_in INTEGER NOT NULL, created_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS cart_items (
    shopper_id TEXT NOT NULL, product_id TEXT NOT NULL, qty INTEGER NOT NULL,
    PRIMARY KEY (shopper_id, product_id));
CREATE TABLE IF NOT EXISTS carts (
    shopper_id TEXT PRIMARY KEY, status TEXT NOT NULL, updated_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS exposures (
    shopper_id TEXT PRIMARY KEY, arm TEXT NOT NULL, channel TEXT NOT NULL, discount_percent INTEGER NOT NULL,
    in_experiment INTEGER NOT NULL, source TEXT NOT NULL, cart_value INTEGER NOT NULL, abandoned_at REAL NOT NULL,
    message TEXT, clicked_at REAL, opted_out_at REAL, returned_at REAL, ordered_at REAL,
    revenue INTEGER, discount_given INTEGER, message_cost REAL NOT NULL DEFAULT 0);
"""
# open -> deciding (worker asking Flagsmith) -> abandoned (nudge decided and saved) | failed
CART_OPEN, CART_DECIDING, CART_ABANDONED, CART_FAILED = "open", "deciding", "abandoned", "failed"
_ONCE_COLUMNS = frozenset({"clicked_at", "opted_out_at", "returned_at"})


@dataclass(frozen=True)
class Shopper:
    id: str
    source: str
    whatsapp_opt_in: bool


@dataclass(frozen=True)
class Exposure:
    shopper_id: str
    arm: str
    channel: str
    discount_percent: int
    in_experiment: bool
    source: str
    cart_value: int
    abandoned_at: float
    message: str | None = None
    clicked_at: float | None = None
    opted_out_at: float | None = None
    returned_at: float | None = None
    ordered_at: float | None = None
    revenue: int | None = None
    discount_given: int | None = None
    message_cost: float = 0.0


_EXPOSURE_COLUMNS = tuple(Exposure.__dataclass_fields__)


class Store:
    def __init__(self, path: Path) -> None:
        self._path = path
        self._lock = threading.Lock()  # one writer at a time; SQLite serialises anyway
        with self._connect() as db:
            db.executescript(_SCHEMA)
            columns = {row[1] for row in db.execute("PRAGMA table_info(exposures)")}
            if "message_cost" not in columns:
                _add_message_cost(db)

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        db = sqlite3.connect(self._path, timeout=10)
        try:
            with self._lock, db:
                yield db
        finally:
            db.close()

    # shoppers -----------------------------------------------------------------
    def create_shopper(self, shopper: Shopper, now: float) -> None:
        with self._connect() as db:
            db.execute("INSERT INTO shoppers VALUES (?, ?, ?, ?)",
                       (shopper.id, shopper.source, int(shopper.whatsapp_opt_in), now))

    def get_shopper(self, shopper_id: str) -> Shopper | None:
        with self._connect() as db:
            row = db.execute("SELECT id, source, whatsapp_opt_in FROM shoppers WHERE id = ?",
                             (shopper_id,)).fetchone()
        return Shopper(row[0], row[1], bool(row[2])) if row else None

    # carts --------------------------------------------------------------------
    def add_item(self, shopper_id: str, product_id: str, now: float) -> None:
        with self._connect() as db:
            db.execute(
                "INSERT INTO cart_items VALUES (?, ?, 1) "
                "ON CONFLICT (shopper_id, product_id) DO UPDATE SET qty = qty + 1",
                (shopper_id, product_id),
            )
            db.execute(
                "INSERT INTO carts VALUES (?, ?, ?) ON CONFLICT (shopper_id) DO UPDATE SET updated_at = ?",
                (shopper_id, CART_OPEN, now, now),
            )

    def cart_items(self, shopper_id: str) -> tuple[tuple[str, int], ...]:
        with self._connect() as db:
            rows = db.execute("SELECT product_id, qty FROM cart_items WHERE shopper_id = ? ORDER BY product_id",
                              (shopper_id,)).fetchall()
        return tuple((str(pid), int(qty)) for pid, qty in rows)

    def cart_status(self, shopper_id: str) -> str | None:
        with self._connect() as db:
            row = db.execute("SELECT status FROM carts WHERE shopper_id = ?", (shopper_id,)).fetchone()
        return row[0] if row else None

    def claim_idle_carts(self, idle_before: float) -> tuple[str, ...]:
        """Claim open carts idle since `idle_before`, once per shopper, and return them."""
        with self._connect() as db:
            rows = db.execute(
                "SELECT c.shopper_id FROM carts c LEFT JOIN exposures e ON e.shopper_id = c.shopper_id "
                "WHERE c.status = ? AND c.updated_at < ? AND e.shopper_id IS NULL",
                (CART_OPEN, idle_before),
            ).fetchall()
            ids = tuple(r[0] for r in rows)
            db.executemany("UPDATE carts SET status = ? WHERE shopper_id = ?", [(CART_DECIDING, i) for i in ids])
        return ids

    def mark_cart_failed(self, shopper_id: str) -> None:
        with self._connect() as db:
            db.execute("UPDATE carts SET status = ? WHERE shopper_id = ?", (CART_FAILED, shopper_id))

    def retry_later(self, shopper_id: str, now: float) -> None:
        """Put a claimed cart back, idle from `now`, so the worker tries again one abandonment window later."""
        with self._connect() as db:
            db.execute("UPDATE carts SET status = ?, updated_at = ? WHERE shopper_id = ? AND status = ?",
                       (CART_OPEN, now, shopper_id, CART_DECIDING))

    def release_undecided(self) -> int:
        """After a restart, carts left mid-decision go back to open."""
        with self._connect() as db:
            return db.execute("UPDATE carts SET status = ? WHERE status = ?", (CART_OPEN, CART_DECIDING)).rowcount

    def clear_cart(self, shopper_id: str) -> None:
        with self._connect() as db:
            db.execute("DELETE FROM cart_items WHERE shopper_id = ?", (shopper_id,))
            db.execute("DELETE FROM carts WHERE shopper_id = ?", (shopper_id,))

    # exposures ----------------------------------------------------------------
    def record_exposure(self, exposure: Exposure) -> bool:
        """Save the decision, but only if the cart is still waiting for it. False if the shopper bought meanwhile."""
        values = tuple(getattr(exposure, c) for c in _EXPOSURE_COLUMNS)
        placeholders = ", ".join("?" for _ in _EXPOSURE_COLUMNS)
        with self._connect() as db:
            # Only now does the cart count as abandoned, so nobody sees "abandoned" before the nudge exists.
            moved = db.execute("UPDATE carts SET status = ? WHERE shopper_id = ? AND status = ?",
                               (CART_ABANDONED, exposure.shopper_id, CART_DECIDING))
            if moved.rowcount != 1:
                return False
            db.execute(f"INSERT INTO exposures ({', '.join(_EXPOSURE_COLUMNS)}) VALUES ({placeholders})", values)
        return True

    def get_exposure(self, shopper_id: str) -> Exposure | None:
        with self._connect() as db:
            row = db.execute(f"SELECT {', '.join(_EXPOSURE_COLUMNS)} FROM exposures WHERE shopper_id = ?",
                             (shopper_id,)).fetchone()
        return _exposure(row) if row else None

    def all_exposures(self) -> tuple[Exposure, ...]:
        with self._connect() as db:
            rows = db.execute(f"SELECT {', '.join(_EXPOSURE_COLUMNS)} FROM exposures ORDER BY abandoned_at").fetchall()
        return tuple(_exposure(r) for r in rows)

    def set_once(self, shopper_id: str, column: str, now: float) -> bool:
        """Stamp clicked_at / opted_out_at / returned_at the first time only. True if this call stamped it."""
        if column not in _ONCE_COLUMNS:
            raise ValueError(f"not a one-time column: {column!r}")
        with self._connect() as db:
            done = db.execute(f"UPDATE exposures SET {column} = ? WHERE shopper_id = ? AND {column} IS NULL",
                              (now, shopper_id))
        return done.rowcount == 1

    def record_order(self, shopper_id: str, revenue: int, discount_given: int, now: float) -> bool:
        """Attach the order to the shopper's abandoned cart. True if this is the cart's first order."""
        with self._connect() as db:
            done = db.execute(
                "UPDATE exposures SET ordered_at = ?, revenue = ?, discount_given = ? "
                "WHERE shopper_id = ? AND ordered_at IS NULL",
                (now, revenue, discount_given, shopper_id),
            )
        return done.rowcount == 1


def _add_message_cost(db: sqlite3.Connection) -> None:
    """Upgrade a database from before message costs. Earlier WhatsApp messages get the published rate,
    so old and new rows compare fairly; email and holdout stay at 0."""
    try:
        db.execute("ALTER TABLE exposures ADD COLUMN message_cost REAL NOT NULL DEFAULT 0")
    except sqlite3.OperationalError as exc:  # another process upgraded it a moment ago
        if "duplicate column" not in str(exc):
            raise
        return
    db.execute("UPDATE exposures SET message_cost = ? WHERE channel = 'whatsapp' AND message IS NOT NULL",
               (DEFAULT_WHATSAPP_COST_INR,))


def _exposure(row: tuple) -> Exposure:
    data = dict(zip(_EXPOSURE_COLUMNS, row, strict=True))
    return Exposure(**{**data, "in_experiment": bool(data["in_experiment"])})
