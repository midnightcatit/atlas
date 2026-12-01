"""Lab 34: a tangled module, its layered replacement, and an order state machine.

The tangled version does parsing, pricing, and formatting in one function, so it
is hard to change and hard to test in pieces. The layered version splits the same
work into one job per function. The state machine turns the order lifecycle into
legal moves, so an illegal move is refused instead of silently accepted.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

FEE_RATE = 0.001


def process_line_tangled(line: str) -> str:
    """Parsing, validation, pricing, and formatting, all in one function."""
    parts = line.split(',')
    if len(parts) != 3:
        return 'ERROR'
    side, qty_text, price_text = parts
    try:
        qty = int(qty_text)
        price = float(price_text)
    except ValueError:
        return 'ERROR'
    if qty <= 0 or price <= 0:
        return 'ERROR'
    notional = qty * price
    fee = notional * FEE_RATE
    return f'{side} {qty}@{price:.2f} notional={notional:.2f} fee={fee:.2f}'


@dataclass(frozen=True)
class Order:
    side: str
    qty: int
    price: float


@dataclass(frozen=True)
class Decision:
    notional: float
    fee: float


def parse_order(line: str) -> Order:
    """One job: text in, a validated Order out, or a ValueError."""
    parts = line.split(',')
    if len(parts) != 3:
        raise ValueError(f'expected 3 fields, got {len(parts)}')
    side, qty_text, price_text = parts
    qty = int(qty_text)
    price = float(price_text)
    if qty <= 0 or price <= 0:
        raise ValueError('quantity and price must be positive')
    return Order(side.strip(), qty, price)


def decide(order: Order) -> Decision:
    """One job: apply the domain rules to an Order."""
    notional = order.qty * order.price
    return Decision(notional, notional * FEE_RATE)


def render(order: Order, decision: Decision) -> str:
    """One job: turn a decision into the output text."""
    return (
        f'{order.side} {order.qty}@{order.price:.2f} '
        f'notional={decision.notional:.2f} fee={decision.fee:.2f}'
    )


def process_line(line: str) -> str:
    """The layered pipeline: parse, decide, render."""
    try:
        order = parse_order(line)
    except ValueError:
        return 'ERROR'
    return render(order, decide(order))


class OrderState(Enum):
    NEW = 'new'
    ACCEPTED = 'accepted'
    PARTIAL = 'partial'
    FILLED = 'filled'
    CANCELED = 'canceled'


LEGAL: dict[OrderState, dict[str, OrderState]] = {
    OrderState.NEW: {'submit': OrderState.ACCEPTED},
    OrderState.ACCEPTED: {
        'partial_fill': OrderState.PARTIAL,
        'fill': OrderState.FILLED,
        'cancel': OrderState.CANCELED,
    },
    OrderState.PARTIAL: {'fill': OrderState.FILLED, 'cancel': OrderState.CANCELED},
    OrderState.FILLED: {},
    OrderState.CANCELED: {},
}


def transition(state: OrderState, event: str) -> OrderState:
    """Move to the next state, or raise if the move is not legal."""
    nxt = LEGAL[state].get(event)
    if nxt is None:
        raise ValueError(f'illegal move: {event} from {state.value}')
    return nxt
