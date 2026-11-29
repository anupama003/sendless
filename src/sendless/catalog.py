"""The store's products and cart pricing. Prices are whole rupees."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from types import MappingProxyType

PHOTO_HOST = "https://images.unsplash.com/photo-"  # Unsplash licence: free to use, no attribution required


@dataclass(frozen=True)
class Product:
    id: str
    name: str
    price: int
    material: str = ""
    photo: str = ""  # Unsplash photo id; chosen with no brand marks visible

    def image(self, width: int) -> str:
        return f"{PHOTO_HOST}{self.photo}?w={width}&h={width * 5 // 4}&fit=crop&crop=entropy&auto=format&q=72"


PRODUCTS = MappingProxyType({
    p.id: p
    for p in (
        Product("court", "Court sneaker", 3490, "White leather, tan suede", "1603808033192-082d6919d3e1"),
        Product("slipon", "Canvas slip-on", 1990, "Navy canvas", "1606846859455-1af0b84947f3"),
        Product("brogue", "Suede brogue", 4290, "Sage suede", "1560343090-f0409e92791a"),
        Product("loafer", "Horsebit loafer", 4990, "Tan calf leather", "1616406432452-07bc5938759d"),
        Product("chelsea", "Chelsea boot", 6490, "Brown leather", "1777987601677-3059be0e1388"),
        Product("suede", "Suede Chelsea", 5790, "Tobacco suede", "1608629601270-a0007becead3"),
    )
})


@dataclass(frozen=True)
class CartLine:
    product: Product
    qty: int

    @property
    def subtotal(self) -> int:
        return self.product.price * self.qty


def cart_lines(items: Iterable[tuple[str, int]]) -> tuple[CartLine, ...]:
    return tuple(CartLine(PRODUCTS[pid], qty) for pid, qty in items if pid in PRODUCTS and qty > 0)


def cart_total(lines: Iterable[CartLine]) -> int:
    return sum(line.subtotal for line in lines)


def discount_amount(total: int, percent: int) -> int:
    return total * percent // 100
