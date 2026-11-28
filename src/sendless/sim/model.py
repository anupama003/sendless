"""How one simulated shopper behaves. Pure functions: no I/O, no knowledge of arms.

A shopper only ever sees what the app shows them (the message text, its
channel, and an offer if there is one), the same as a real person would.

A message can help (the shopper taps it and comes back) or hurt (the shopper
finds it unwelcome, opts out, and stays away even if they would have come back
on their own). So sending nothing can win, and the experiment can show it.
"""

from __future__ import annotations

import random
import tomllib
from dataclasses import dataclass, fields
from pathlib import Path

from sendless.catalog import PRODUCTS

DEFAULT_POPULATION = Path(__file__).with_name("population.toml")


@dataclass(frozen=True)
class Population:
    whatsapp_opt_in: float
    checkout_now: float
    price_sensitive: float
    max_items: int
    organic_return: float
    read_whatsapp: float
    read_email: float
    click_reminder: float
    click_discount_sensitive: float
    click_discount_other: float
    annoyance_when_read: float
    buy_default: float
    buy_sensitive_full_price: float
    buy_sensitive_discount: float

    def __post_init__(self) -> None:
        for name, value in vars(self).items():
            if name != "max_items" and not 0.0 <= value <= 1.0:
                raise ValueError(f"population.{name} must be between 0 and 1, got {value}")
        if not 1 <= self.max_items <= len(PRODUCTS):
            raise ValueError(f"population.max_items must be between 1 and {len(PRODUCTS)}")


SWEEPABLE = tuple(f.name for f in fields(Population) if f.name != "max_items")


def load_population(path: Path = DEFAULT_POPULATION) -> Population:
    raw = tomllib.loads(path.read_text(encoding="utf-8"))
    try:
        s, r, m, b = raw["shoppers"], raw["return"], raw["message"], raw["buy_on_return"]
        return Population(
            whatsapp_opt_in=float(s["whatsapp_opt_in"]), checkout_now=float(s["checkout_now"]),
            price_sensitive=float(s["price_sensitive"]), max_items=int(s["max_items"]),
            organic_return=float(r["organic"]),
            read_whatsapp=float(m["read_whatsapp"]), read_email=float(m["read_email"]),
            click_reminder=float(m["click_reminder"]),
            click_discount_sensitive=float(m["click_discount_sensitive"]),
            click_discount_other=float(m["click_discount_other"]),
            annoyance_when_read=float(m["annoyance_when_read"]),
            buy_default=float(b["default"]), buy_sensitive_full_price=float(b["price_sensitive_full_price"]),
            buy_sensitive_discount=float(b["price_sensitive_discount"]),
        )
    except KeyError as exc:
        raise ValueError(f"{path} is missing {exc}") from exc


@dataclass(frozen=True)
class Persona:
    whatsapp_opt_in: bool
    price_sensitive: bool
    checkout_now: bool
    organic_return: bool
    products: tuple[str, ...]
    # Drawn up front so a shopper's luck doesn't depend on which arm they land in.
    u_read: float
    u_click: float
    u_annoy: float
    u_buy: float


def draw_persona(pop: Population, rng: random.Random) -> Persona:
    count = rng.randint(1, pop.max_items)
    return Persona(
        whatsapp_opt_in=rng.random() < pop.whatsapp_opt_in,
        price_sensitive=rng.random() < pop.price_sensitive,
        checkout_now=rng.random() < pop.checkout_now,
        organic_return=rng.random() < pop.organic_return,
        products=tuple(rng.sample(sorted(PRODUCTS), count)),
        u_read=rng.random(), u_click=rng.random(), u_annoy=rng.random(), u_buy=rng.random(),
    )


@dataclass(frozen=True)
class Message:
    channel: str
    offer_percent: int | None


@dataclass(frozen=True)
class Response:
    read: bool
    opted_out: bool
    returns: bool
    via_link: bool  # came back through the message link (which is what applies an offer)
    buys: bool


_STAYS_AWAY = Response(read=True, opted_out=True, returns=False, via_link=False, buys=False)


def respond(persona: Persona, message: Message | None, pop: Population) -> Response:
    read_rate = pop.read_whatsapp if message and message.channel == "whatsapp" else pop.read_email
    read = message is not None and persona.u_read < read_rate
    if read and persona.u_annoy < pop.annoyance_when_read:
        return _STAYS_AWAY  # the message cost us this shopper, organic return included
    has_offer = bool(read and message and message.offer_percent)
    if has_offer:
        click_rate = pop.click_discount_sensitive if persona.price_sensitive else pop.click_discount_other
    else:
        click_rate = pop.click_reminder
    clicked = read and persona.u_click < click_rate
    returns = clicked or persona.organic_return
    via_link = returns and read  # someone who read the message uses its link to come back
    if not persona.price_sensitive:
        buy_rate = pop.buy_default
    else:
        buy_rate = pop.buy_sensitive_discount if (via_link and has_offer) else pop.buy_sensitive_full_price
    return Response(read=read, opted_out=False, returns=returns, via_link=via_link,
                    buys=returns and persona.u_buy < buy_rate)
