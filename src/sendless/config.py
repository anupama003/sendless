"""Settings from the environment, validated once at startup."""

from __future__ import annotations

import os
import re
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

FLAG_MODES = ("flagsmith", "local")
_ENV_KEY = re.compile(r"^[A-Za-z0-9_.-]{1,128}$")
DEFAULT_ABANDON_AFTER_S = 120.0
DEFAULT_DISCOUNT_PERCENT = 10


class ConfigError(ValueError):
    """A setting is missing or invalid."""


@dataclass(frozen=True)
class Settings:
    db_path: Path
    abandon_after_s: float  # an idle cart counts as abandoned after this long
    flags_mode: str  # flagsmith: real experiment; local: dry run, nothing sent
    flagsmith_environment_key: str = ""
    flagsmith_api_url: str = ""
    local_discount_percent: int = DEFAULT_DISCOUNT_PERCENT  # used only when flags_mode is local
    console_token: str = ""  # lets /console open through a tunnel or proxy; loopback never needs it

    def __post_init__(self) -> None:
        if self.flags_mode not in FLAG_MODES:
            raise ConfigError(f"SENDLESS_FLAGS must be one of {FLAG_MODES}, got {self.flags_mode!r}")
        if self.abandon_after_s <= 0:
            raise ConfigError("SENDLESS_ABANDON_AFTER_S must be positive")
        if self.flags_mode == "flagsmith" and not _ENV_KEY.match(self.flagsmith_environment_key):
            raise ConfigError("FLAGSMITH_ENVIRONMENT_KEY is missing or invalid (needed when SENDLESS_FLAGS=flagsmith)")

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> Settings:
        source = os.environ if env is None else env
        try:
            abandon_after = float(source.get("SENDLESS_ABANDON_AFTER_S", DEFAULT_ABANDON_AFTER_S))
        except ValueError as exc:
            raise ConfigError("SENDLESS_ABANDON_AFTER_S must be a number of seconds") from exc
        return cls(
            db_path=Path(source.get("SENDLESS_DB", "sendless.db")),
            abandon_after_s=abandon_after,
            flags_mode=source.get("SENDLESS_FLAGS", "flagsmith"),
            flagsmith_environment_key=source.get("FLAGSMITH_ENVIRONMENT_KEY", "").strip(),
            flagsmith_api_url=source.get("FLAGSMITH_API_URL", "").strip(),
            console_token=source.get("SENDLESS_CONSOLE_TOKEN", "").strip(),
        )


def load_dotenv(path: Path = Path(".env")) -> None:
    """Read KEY=VALUE lines into the environment without overriding what is already set."""
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        key, sep, value = line.strip().partition("=")
        if sep and key and not key.startswith("#"):
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))
