from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from sendless.config import Settings
from sendless.flags import LocalFlags, NudgePlan
from sendless.web import create_app


class FixedFlags(LocalFlags):
    """Local flags that always serve one arm, so a test controls the branch it exercises."""

    def __init__(self, arm: str, channel: str = "whatsapp", enabled: bool = True) -> None:
        super().__init__(discount_percent=10)
        self._plan = NudgePlan(arm, channel, 10, True) if enabled else None

    def plan(self, shopper_id, traits):
        self.last_traits = dict(traits)
        return self._plan


def seed_exposure(store, exposure) -> None:
    """Put a shopper's cart through claim -> decision, the only way an exposure gets saved."""
    if store.get_shopper(exposure.shopper_id) is None:
        from sendless.store import Shopper
        store.create_shopper(Shopper(exposure.shopper_id, exposure.source, True), now=0)
    store.add_item(exposure.shopper_id, "slipon", now=0)
    store.claim_idle_carts(idle_before=1)
    assert store.record_exposure(exposure)


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(db_path=tmp_path / "test.db", abandon_after_s=60, flags_mode="local")


@pytest.fixture
def make_client(settings: Settings):
    def build(flags: LocalFlags) -> TestClient:
        return TestClient(create_app(settings, flags, run_worker=False))
    return build
