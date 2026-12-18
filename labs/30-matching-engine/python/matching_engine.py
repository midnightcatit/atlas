"""Lab 24: matching engines and exchange protocols, in Python.

A matching engine applies one incoming order at a time against the book and
produces the trades that result. This lab builds the price-time priority engine:
an incoming order crosses the opposite side from the best price, oldest order
first, and every trade prints at the resting order's price. Whatever does not
fill rests in the book. Prices are integer ticks.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class Order:
    id: int
    side: str  # "buy" or "sell"
    price: int
    qty: int
    seq: int


@dataclass
class Trade:
    """A fill. `price` is the resting order's price, `qty` the matched quantity."""

    resting_id: int
    incoming_id: int
    price: int
    qty: int


class MatchingEngine:
    """A price-time priority limit order book that matches incoming orders."""

    def __init__(self) -> None:
        self._bids: dict[int, list[Order]] = {}
        self._asks: dict[int, list[Order]] = {}
        self._seq = 0

    def _best_ask(self) -> int | None:
        return min(self._asks) if self._asks else None

    def _best_bid(self) -> int | None:
        return max(self._bids) if self._bids else None

    def best_ask(self) -> int | None:
        return self._best_ask()

    def best_bid(self) -> int | None:
        return self._best_bid()

    def depth(self, side: str, price: int) -> int:
        book = self._bids if side == "buy" else self._asks
        return sum(o.qty for o in book.get(price, []))

    def limit(self, order_id: int, side: str, price: int, qty: int) -> list[Trade]:
        """Submit a limit order. Returns the trades it produced, and rests any remainder."""
        self._seq += 1
        incoming = Order(order_id, side, price, qty, self._seq)
        trades = self._match(incoming)
        if incoming.qty > 0:
            book = self._bids if side == "buy" else self._asks
            book.setdefault(price, []).append(incoming)
        return trades

    def _match(self, incoming: Order) -> list[Trade]:
        trades: list[Trade] = []
        if incoming.side == "buy":
            while incoming.qty > 0:
                best = self._best_ask()
                if best is None or best > incoming.price:
                    break
                trades.extend(self._take(self._asks, best, incoming))
        else:
            while incoming.qty > 0:
                best = self._best_bid()
                if best is None or best < incoming.price:
                    break
                trades.extend(self._take(self._bids, best, incoming))
        return trades

    def _take(self, book: dict[int, list[Order]], price: int, incoming: Order) -> list[Trade]:
        """Fill against the level at `price`, oldest resting order first."""
        trades: list[Trade] = []
        level = book[price]
        while level and incoming.qty > 0:
            resting = level[0]
            fill = min(resting.qty, incoming.qty)
            trades.append(Trade(resting.id, incoming.id, resting.price, fill))
            resting.qty -= fill
            incoming.qty -= fill
            if resting.qty == 0:
                level.pop(0)
        if not level:
            del book[price]
        return trades
