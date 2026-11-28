from __future__ import annotations

import json

import pytest

from sendless.setup_flagsmith import FlagInfo, FlagsmithCLIError, experiment_payload, setup


class FakeCLI:
    """Records every flagsmith command and answers like the CLI would."""

    def __init__(self, existing=()):
        self.calls = []
        self.features = {name: {"id": i + 1, "multivariate_options": []} for i, name in enumerate(existing)}
        self.next_id = 100

    def __call__(self, args, stdin=None):
        self.calls.append((tuple(args), json.loads(stdin) if stdin else None))
        if args[:2] == ["feature", "get"]:
            if args[2] not in self.features:
                raise FlagsmithCLIError("feature not found")
            return json.dumps(self.features[args[2]])
        if args[:2] == ["feature", "create"]:
            self.features[args[2]] = {"id": len(self.features) + 1, "multivariate_options": []}
            return ""
        if args[:3] == ["feature", "variant", "add"]:
            options = self.features[args[3]]["multivariate_options"]
            options.append({"key": args[args.index("--key") + 1], "id": 50 + len(options)})
            return ""
        if args[0] == "api":
            self.next_id += 1
            return json.dumps({"id": self.next_id, "status": "running"})
        raise AssertionError(f"unexpected command {args}")


def commands(cli, prefix):
    return [c for c, _ in cli.calls if c[: len(prefix)] == prefix]


def test_setup_creates_flags_metrics_and_a_running_experiment(tmp_path):
    cli = FakeCLI()
    state = setup("ENVKEY", start=True, cli=cli, state_file=tmp_path / "state.json")
    created = [c[2] for c in commands(cli, ("feature", "create"))]
    assert created == ["nudge_channel", "discount_percent", "nudges_enabled", "cart_nudge"]
    assert ("feature", "create", "cart_nudge", "--value", "reminder", "--enabled") in commands(cli, ("feature",))
    assert sorted(c[c.index("--key") + 1] for c in commands(cli, ("feature", "variant"))) == ["discount", "holdout"]
    assert len([c for c in commands(cli, ("api",)) if "experiment-metrics" in c[1]]) == 5
    assert state["status"] == "running" and set(state["metrics"]) == {
        "returned_to_cart", "order_placed", "revenue", "opted_out", "message_cost"}


def test_second_run_reuses_the_state_and_creates_nothing(tmp_path):
    path = tmp_path / "state.json"
    setup("ENVKEY", start=False, cli=FakeCLI(), state_file=path)
    again = FakeCLI()
    state = setup("ENVKEY", start=True, cli=again, state_file=path)
    assert [c[0] for c, _ in again.calls] == ["api"] and "start" in again.calls[0][0][1]
    assert state["status"] == "running"


def test_existing_flags_are_not_recreated(tmp_path):
    cli = FakeCLI(existing=("nudge_channel", "discount_percent", "nudges_enabled"))
    setup("ENVKEY", start=False, cli=cli, state_file=tmp_path / "s.json")
    assert [c[2] for c in commands(cli, ("feature", "create"))] == ["cart_nudge"]


def test_auth_errors_are_not_mistaken_for_a_missing_flag(tmp_path):
    def broken(args, stdin=None):
        raise FlagsmithCLIError("401 unauthorized")
    with pytest.raises(FlagsmithCLIError, match="401"):
        setup("ENVKEY", start=False, cli=broken, state_file=tmp_path / "s.json")


def test_payload_splits_traffic_and_marks_the_guardrail():
    payload = experiment_payload(FlagInfo(7, {"holdout": 1, "discount": 2}),
                                 {"returned_to_cart": 11, "order_placed": 12, "revenue": 13, "opted_out": 14,
                                  "message_cost": 15})
    allocations = payload["experiment_rollout"]["multivariate_feature_state_values"]
    assert [a["percentage_allocation"] for a in allocations] == [33, 33]
    assert payload["experiment_rollout"]["feature_state_value"]["value"] == "reminder"
    assert {"metric": 14, "expected_direction": "not_increase"} in payload["metrics"]
