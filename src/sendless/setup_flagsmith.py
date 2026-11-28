"""Create the flags, metrics and experiment in Flagsmith through the official CLI.

Every call uses the credentials from your own `flagsmith login`, so SendLess
never sees an admin key. The segment override on `nudge_channel` is a
dashboard step (see the README).
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from sendless.config import DEFAULT_DISCOUNT_PERCENT
from sendless.experiment import (
    ARMS,
    CHANNEL_FLAG,
    CONTROL,
    DISCOUNT_FLAG,
    EXPERIMENT_FLAG,
    EXPERIMENT_NAME,
    HYPOTHESIS,
    KILL_SWITCH,
    METRICS,
)

CLI_TIMEOUT_S = 60
STATE_FILE = Path("flagsmith-state.json")
_NOT_FOUND = re.compile(r"not found|404|does not exist|no feature", re.IGNORECASE)
CliRunner = Callable[[Sequence[str], str | None], str]

# (flag, value or None for a plain on/off flag)
CONFIG_FLAGS = ((CHANNEL_FLAG, "whatsapp"), (DISCOUNT_FLAG, str(DEFAULT_DISCOUNT_PERCENT)), (KILL_SWITCH, None))


class FlagsmithCLIError(RuntimeError):
    """The flagsmith CLI is missing, failed, or printed something unexpected."""


def default_cli(args: Sequence[str], stdin: str | None = None) -> str:
    binary = shutil.which("flagsmith")
    if binary is None:
        raise FlagsmithCLIError("Install the Flagsmith CLI (`brew install Flagsmith/tap/flagsmith`), "
                                "then run `flagsmith login` and `flagsmith init`.")
    try:
        done = subprocess.run([binary, *args], input=stdin, capture_output=True, text=True,
                              timeout=CLI_TIMEOUT_S, check=False)
    except subprocess.TimeoutExpired as exc:
        raise FlagsmithCLIError(f"flagsmith {' '.join(args[:3])} timed out") from exc
    if done.returncode != 0:
        raise FlagsmithCLIError(f"flagsmith {' '.join(args[:3])} failed: {done.stderr.strip()}")
    return done.stdout


def _json(cli: CliRunner, args: Sequence[str], body: Mapping[str, Any] | None = None) -> Any:
    output = cli(args, json.dumps(body) if body is not None else None)
    if not output.strip():
        return {}
    try:
        return json.loads(output)
    except json.JSONDecodeError as exc:
        raise FlagsmithCLIError(f"unexpected output from flagsmith {' '.join(args[:3])}: {output[:200]}") from exc


def _post(cli: CliRunner, path: str, body: Mapping[str, Any]) -> Any:
    return _json(cli, ["api", path, "-X", "POST", "--input", "-"], body)


def _get_feature(cli: CliRunner, flag: str) -> Mapping[str, Any] | None:
    try:
        feature = _json(cli, ["feature", "get", flag, "--json"])
    except FlagsmithCLIError as exc:
        if _NOT_FOUND.search(str(exc)) and "unexpected output" not in str(exc):
            return None
        raise  # auth, network or permission problems must not look like "flag missing"
    return feature if isinstance(feature, Mapping) and "id" in feature else None


def ensure_config_flag(cli: CliRunner, flag: str, value: str | None) -> None:
    if _get_feature(cli, flag) is None:
        cli(["feature", "create", flag, *(["--value", value] if value is not None else []), "--enabled"], None)


@dataclass(frozen=True)
class FlagInfo:
    feature_id: int
    variant_ids: Mapping[str, int]


def _flag_info(feature: Mapping[str, Any]) -> FlagInfo:
    options = feature.get("multivariate_options") or []
    return FlagInfo(int(feature["id"]), {str(o["key"]): int(o["id"]) for o in options if o.get("key") and o.get("id")})


def ensure_experiment_flag(cli: CliRunner) -> FlagInfo:
    """`cart_nudge`: value = the control (reminder), one keyed variant per other arm."""
    feature = _get_feature(cli, EXPERIMENT_FLAG)
    if feature is None:
        cli(["feature", "create", EXPERIMENT_FLAG, "--value", CONTROL, "--enabled"], None)
        feature = _get_feature(cli, EXPERIMENT_FLAG)
    if feature is None:
        raise FlagsmithCLIError(f"could not read flag {EXPERIMENT_FLAG!r} after creating it")
    missing = [a for a in ARMS if a != CONTROL and a not in _flag_info(feature).variant_ids]
    for arm in missing:
        cli(["feature", "variant", "add", EXPERIMENT_FLAG, "--value", arm, "--key", arm, "--weight", "0"], None)
    if missing:
        feature = _get_feature(cli, EXPERIMENT_FLAG)
        if feature is None:
            raise FlagsmithCLIError(f"could not read flag {EXPERIMENT_FLAG!r} after adding variants")
    return _flag_info(feature)


def create_metrics(cli: CliRunner, env_key: str) -> dict[str, int]:
    ids = {}
    for spec in METRICS:
        body = {"name": spec.name, "aggregation": spec.aggregation, "direction": spec.direction,
                "definition": {"version": 1, "event": spec.event}}
        ids[spec.event] = int(_post(cli, f"api/v1/environments/{env_key}/experiment-metrics/", body)["id"])
    return ids


def experiment_payload(info: FlagInfo, metric_ids: Mapping[str, int]) -> dict[str, Any]:
    variants = sorted(info.variant_ids.items())
    share = 100 // len(ARMS)  # 33 / 33, and the control keeps the remaining 34
    return {
        "feature": info.feature_id, "name": EXPERIMENT_NAME, "hypothesis": HYPOTHESIS,
        "metrics": [{"metric": metric_ids[s.event], "expected_direction": s.expected_direction} for s in METRICS],
        "experiment_rollout": {
            "enabled": True, "rollout_percentage": 100,
            "feature_state_value": {"type": "string", "value": CONTROL},
            "multivariate_feature_state_values": [
                {"multivariate_feature_option": option_id, "percentage_allocation": share} for _, option_id in variants
            ],
        },
    }


def setup(env_key: str, start: bool, cli: CliRunner = default_cli, state_file: Path = STATE_FILE) -> dict[str, Any]:
    """Create everything once. The state file stops a second run from duplicating metrics or experiments."""
    if state_file.exists():
        state = json.loads(state_file.read_text(encoding="utf-8"))
    else:
        for flag, value in CONFIG_FLAGS:
            ensure_config_flag(cli, flag, value)
        info = ensure_experiment_flag(cli)
        metric_ids = create_metrics(cli, env_key)
        created = _post(cli, f"api/v1/environments/{env_key}/experiments/", experiment_payload(info, metric_ids))
        state = {"environment": env_key, "experiment_id": int(created["id"]), "metrics": metric_ids,
                 "status": "created"}
        state_file.write_text(json.dumps(state, indent=2), encoding="utf-8")
    if start and state.get("status") != "running":
        _post(cli, f"api/v1/environments/{env_key}/experiments/{state['experiment_id']}/start/", {})
        state = {**state, "status": "running"}
        state_file.write_text(json.dumps(state, indent=2), encoding="utf-8")
    return state
