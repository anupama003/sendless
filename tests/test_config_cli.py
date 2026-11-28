from __future__ import annotations

import os

import pytest

from sendless.cli import main
from sendless.config import ConfigError, Settings, load_dotenv
from sendless.store import Store
from tests.conftest import seed_exposure
from tests.test_verdict import carts


def test_settings_from_env_defaults_need_a_flagsmith_key():
    with pytest.raises(ConfigError, match="FLAGSMITH_ENVIRONMENT_KEY"):
        Settings.from_env({})
    settings = Settings.from_env({"FLAGSMITH_ENVIRONMENT_KEY": "abc123", "SENDLESS_ABANDON_AFTER_S": "2"})
    assert settings.abandon_after_s == 2 and settings.flags_mode == "flagsmith"


@pytest.mark.parametrize("env", [{"SENDLESS_FLAGS": "magic"}, {"SENDLESS_FLAGS": "local", "SENDLESS_ABANDON_AFTER_S": "0"},
                                 {"SENDLESS_FLAGS": "local", "SENDLESS_ABANDON_AFTER_S": "soon"}])
def test_invalid_settings_are_rejected(env):
    with pytest.raises(ConfigError):
        Settings.from_env(env)


def test_load_dotenv_does_not_override(tmp_path, monkeypatch):
    path = tmp_path / ".env"
    path.write_text("# comment\nSENDLESS_TEST_A=from_file\nSENDLESS_TEST_B='quoted'\n")
    monkeypatch.setenv("SENDLESS_TEST_A", "already")
    monkeypatch.delenv("SENDLESS_TEST_B", raising=False)
    load_dotenv(path)
    assert os.environ["SENDLESS_TEST_A"] == "already" and os.environ["SENDLESS_TEST_B"] == "quoted"
    monkeypatch.delenv("SENDLESS_TEST_B")


def test_verdict_command_reads_the_database(tmp_path, capsys):
    db = tmp_path / "v.db"
    store = Store(db)
    for row in carts("holdout", 60, 5, 2, 900) + carts("reminder", 60, 9, 4, 900) + carts("discount", 60, 9, 4, 900):
        seed_exposure(store, row)
    assert main(["verdict", "--db", str(db), "--source", "sim"]) == 0
    assert "KEEP" in capsys.readouterr().out


def test_verdict_command_without_a_database(tmp_path, capsys):
    assert main(["verdict", "--db", str(tmp_path / "missing.db"), "--source", "real"]) == 1


def test_setup_command_reports_a_missing_cli(monkeypatch, capsys):
    monkeypatch.setenv("FLAGSMITH_ENVIRONMENT_KEY", "abc123")
    monkeypatch.setenv("SENDLESS_FLAGS", "flagsmith")
    monkeypatch.setenv("PATH", "/nonexistent")
    monkeypatch.chdir(os.path.dirname(__file__))
    assert main(["setup"]) == 1
    assert "Flagsmith CLI" in capsys.readouterr().err
