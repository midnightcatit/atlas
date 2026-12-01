"""Lab 23: market microstructure and order books, in Python.

A limit order book is two sorted lists of resting orders with a rule for who
fills first. This lab builds the book: a price-level map for each side, holding
orders in arrival order, with add, cancel, and the top-of-book queries a reader
needs. Prices are integer ticks, so there is no floating-point drift in the book.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class Order:
    """A resting order. `seq` is its arrival number, which sets time priority."""

    id: int
    side: str  # "buy" or "sell"
    price: int  # in ticks
    qty: int
    seq: int


class OrderBook:
    """A limit order book with price levels and FIFO order at each level."""

    def __init__(self) -> None:
        self._bids: dict[int, list[Order]] = {}
        self._asks: dict[int, list[Order]] = {}
        self._by_id: dict[int, Order] = {}
        self._seq = 0

    def add(self, order_id: int, side: str, price: int, qty: int) -> Order:
        """Add a resting order. Later orders at the same price queue behind earlier ones."""
        self._seq += 1
        order = Order(order_id, side, price, qty, self._seq)
        book = self._bids if side == "buy" else self._asks
        book.setdefault(price, []).append(order)
        self._by_id[order_id] = order
        return order

    def cancel(self, order_id: int) -> bool:
        """Remove an order. Returns False if it is not in the book."""
        order = self._by_id.pop(order_id, None)
        if order is None:
            return False
        book = self._bids if order.side == "buy" else self._asks
        level = book.get(order.price)
        if level is not None:
            level.remove(order)
            if not level:
                del book[order.price]
        return True

    def best_bid(self) -> int | None:
        """The highest buy price, or None if there are no bids."""
        return max(self._bids) if self._bids else None

    def best_ask(self) -> int | None:
        """The lowest sell price, or None if there are no asks."""
        return min(self._asks) if self._asks else None

    def spread(self) -> int | None:
        """The gap between best bid and best ask, or None if a side is empty."""
        bid, ask = self.best_bid(), self.best_ask()
        return None if bid is None or ask is None else ask - bid

    def midpoint(self) -> float | None:
        """Halfway between best bid and best ask."""
        bid, ask = self.best_bid(), self.best_ask()
        return None if bid is None or ask is None else (bid + ask) / 2.0

    def depth(self, side: str, price: int) -> int:
        """Total resting quantity at a price on a side."""
        book = self._bids if side == "buy" else self._asks
        return sum(o.qty for o in book.get(price, []))

    def level_orders(self, side: str, price: int) -> list[Order]:
        """The orders at a level, in time priority order. Exposed for tests."""
        book = self._bids if side == "buy" else self._asks
        return list(book.get(price, []))
