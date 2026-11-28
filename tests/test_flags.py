from __future__ import annotations

from types import SimpleNamespace

import pytest
from flagsmith.exceptions import FlagsmithFeatureDoesNotExistError

from sendless.config import Settings
from sendless.flags import FlagsmithFlags, LocalFlags, build_flags, parse_discount


class FakeFlags:
    def __init__(self, values, enabled=True):
        self._values, self._enabled = values, enabled

    def is_feature_enabled(self, name):
        return self._enabled

    def get_feature_value(self, name):
        if name not in self._values:
            raise FlagsmithFeatureDoesNotExistError(name)
        return self._values[name]


class FakeClient:
    def __init__(self, arm="discount", channel="email", discount="15", enabled=True, in_experiment=True,
                 cost="0.8631"):
        values = {"nudge_channel": channel, "discount_percent": discount, "cart_nudge": "reminder"}
        if cost is not None:
            values["message_cost_whatsapp"] = cost
        self.flags = FakeFlags(values, enabled)
        self.experiment_flag = SimpleNamespace(value=arm, experiment=SimpleNamespace(in_experiment=in_experiment))
        self.calls, self.events, self.closed = [], [], False

    def get_identity_flags(self, identifier, traits=None):
        self.calls.append(("identity", identifier, traits))
        return self.flags

    def get_environment_flags(self):
        return self.flags

    def get_experiment_flag(self, name, identifier, traits=None):
        self.calls.append(("experiment", name, identifier))
        return self.experiment_flag

    def track_event(self, event, identifier=None, value=None):
        self.events.append((event, identifier, value))

    def close(self):
        self.closed = True


TRAITS = {"whatsapp_opt_in": False, "cart_value": 500, "source": "real"}


def test_plan_reads_every_flag_and_records_exposure():
    client = FakeClient()
    plan = FlagsmithFlags(client).plan("s-1", TRAITS)
    assert (plan.arm, plan.channel, plan.discount_percent, plan.in_experiment) == ("discount", "email", 15, True)
    assert client.calls[0] == ("identity", "s-1", TRAITS)
    assert client.calls[1] == ("experiment", "cart_nudge", "s-1")


def test_kill_switch_off_means_no_plan_and_no_exposure():
    client = FakeClient(enabled=False)
    assert FlagsmithFlags(client).plan("s-1", TRAITS) is None
    assert [c[0] for c in client.calls] == ["identity"]


def test_rolled_out_winner_is_served_outside_the_experiment():
    plan = FlagsmithFlags(FakeClient(arm="reminder", in_experiment=False)).plan("s-1", TRAITS)
    assert plan.arm == "reminder" and plan.in_experiment is False


@pytest.mark.parametrize("client", [FakeClient(arm="free_gift"), FakeClient(channel="sms"), FakeClient(discount="90")])
def test_unexpected_flag_values_raise(client):
    with pytest.raises(ValueError):
        FlagsmithFlags(client).plan("s-1", TRAITS)


def test_track_and_close_pass_through():
    client = FakeClient()
    flags = FlagsmithFlags(client)
    flags.track("s-1", "revenue", 499)
    flags.close()
    assert client.events == [("revenue", "s-1", 499)] and client.closed


@pytest.mark.parametrize("value,expected", [("10", 10), (25, 25), (" 5 ", 5)])
def test_parse_discount(value, expected):
    assert parse_discount(value) == expected


@pytest.mark.parametrize("value", ["ten", "0", "51", None])
def test_parse_discount_rejects(value):
    with pytest.raises(ValueError):
        parse_discount(value)


def test_local_flags_mirror_the_channel_segment_and_split_all_arms():
    flags = LocalFlags(10)
    assert flags.plan("a", {"whatsapp_opt_in": True}).channel == "whatsapp"
    assert flags.plan("a", {"whatsapp_opt_in": False}).channel == "email"
    arms = {flags.plan(f"s-{i}", {}).arm for i in range(60)}
    assert arms == {"holdout", "reminder", "discount"}
    assert flags.plan("a", {}).arm == flags.plan("a", {}).arm


def test_build_flags_local(tmp_path):
    settings = Settings(db_path=tmp_path / "x.db", abandon_after_s=1, flags_mode="local")
    assert isinstance(build_flags(settings), LocalFlags)


def test_whatsapp_nudges_carry_the_flagsmith_message_cost():
    assert FlagsmithFlags(FakeClient(channel="whatsapp")).plan("s-1", TRAITS).message_cost == 0.8631
    assert FlagsmithFlags(FakeClient(channel="email")).plan("s-1", TRAITS).message_cost == 0.0


def test_missing_cost_flag_falls_back_to_the_published_rate_and_is_logged(caplog):
    flags = FlagsmithFlags(FakeClient(channel="whatsapp", cost=None))
    assert flags.plan("s-1", TRAITS).message_cost == 0.8631
    assert "message_cost_whatsapp" in caplog.text
    assert flags.config().whatsapp_cost == "not set"


@pytest.mark.parametrize("cost", ["cheap", "-1", "500"])
def test_bad_message_cost_is_rejected(cost):
    with pytest.raises(ValueError):
        FlagsmithFlags(FakeClient(channel="whatsapp", cost=cost)).plan("s-1", TRAITS)


def test_config_reads_the_live_values():
    config = FlagsmithFlags(FakeClient(channel="whatsapp")).config()
    assert (config.default_channel, config.discount_percent, config.whatsapp_cost, config.source) == (
        "whatsapp", "15", "0.8631", "flagsmith")
    assert LocalFlags(10).config().source == "local"
