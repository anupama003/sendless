"""The store's products and cart pricing. Prices are whole rupees."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from types import MappingProxyType


@dataclass(frozen=True)
class Product:
    id: str
    name: str
    price: int


PRODUCTS = MappingProxyType({
    p.id: p
    for p in (
        Product("kurta", "Cotton kurta", 899),
        Product("sneakers", "Canvas sneakers", 1499),
        Product("earbuds", "Wireless earbuds", 1999),
        Product("bottle", "Steel water bottle", 449),
        Product("backpack", "Everyday backpack", 1299),
        Product("tee", "Graphic tee", 499),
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
