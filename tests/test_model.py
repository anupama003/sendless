from __future__ import annotations

import random
from dataclasses import replace

import pytest

from sendless.sim.model import DEFAULT_POPULATION, Message, Persona, draw_persona, load_population, respond

POP = load_population()
WHATSAPP_REMINDER = Message("whatsapp", None)
WHATSAPP_DISCOUNT = Message("whatsapp", 10)


def persona(**changes) -> Persona:
    base = {"whatsapp_opt_in": True, "price_sensitive": False, "checkout_now": False, "organic_return": False,
                "products": ("slipon",), "u_read": 0.0, "u_click": 0.0, "u_annoy": 0.99, "u_buy": 0.0}
    return Persona(**{**base, **changes})


def test_population_file_is_valid_and_pre_registered_values_load():
    assert 0 < POP.price_sensitive < 1 and POP.max_items == 3


def test_population_rejects_out_of_range_values():
    with pytest.raises(ValueError):
        replace(POP, organic_return=1.5)


def test_population_file_must_be_complete(tmp_path):
    path = tmp_path / "p.toml"
    path.write_text("[shoppers]\nwhatsapp_opt_in = 0.5\n")
    with pytest.raises(ValueError, match="missing"):
        load_population(path)


def test_personas_are_reproducible_from_the_seed():
    assert draw_persona(POP, random.Random("1:7")) == draw_persona(POP, random.Random("1:7"))


def test_no_message_means_only_organic_returns():
    assert respond(persona(), None, POP).returns is False
    back = respond(persona(organic_return=True), None, POP)
    assert back.returns and not back.via_link and not back.read


def test_reader_of_a_reminder_clicks_and_comes_back_through_the_link():
    response = respond(persona(), WHATSAPP_REMINDER, POP)
    assert response.read and response.returns and response.via_link


def test_email_is_read_less_often_than_whatsapp():
    shopper = persona(u_read=0.5)
    assert respond(shopper, Message("whatsapp", None), POP).read
    assert not respond(shopper, Message("email", None), POP).read


def test_discount_only_changes_price_sensitive_shoppers():
    unmoved = persona(u_click=0.3, u_buy=0.3)  # above the reminder click rate, below the sensitive one
    assert respond(unmoved, WHATSAPP_DISCOUNT, POP).returns is False
    moved = persona(price_sensitive=True, u_click=0.3, u_buy=0.3)
    assert respond(moved, WHATSAPP_DISCOUNT, POP).buys is True
    assert respond(moved, WHATSAPP_REMINDER, POP).returns is False


def test_price_sensitive_shopper_back_at_full_price_rarely_buys():
    shopper = persona(price_sensitive=True, organic_return=True, u_read=0.99, u_buy=0.3)
    assert respond(shopper, WHATSAPP_DISCOUNT, POP).buys is False


def test_an_unwelcome_message_costs_the_shopper_even_an_organic_return():
    annoyed = persona(u_annoy=0.0, organic_return=True)
    response = respond(annoyed, WHATSAPP_REMINDER, POP)
    assert response.opted_out and not response.returns and not response.buys
    assert respond(annoyed, None, POP).returns  # with no message they'd have come back


def test_holdout_can_win_when_messages_annoy_enough():
    pop = replace(POP, annoyance_when_read=1.0)
    shopper = persona(organic_return=True)
    assert respond(shopper, None, pop).returns and not respond(shopper, WHATSAPP_REMINDER, pop).returns


def test_every_number_in_the_population_file_is_labelled():
    lines = [line for line in DEFAULT_POPULATION.read_text().splitlines()
             if "=" in line and not line.startswith("#") and "max_items" not in line and "click_discount_other" not in line]
    assert all("SOURCED" in line or "ASSUMPTION" in line for line in lines), lines
