"""Lab 20: a feed-handler pipeline.

A small length-prefixed binary market-data stream is decoded, sequenced, and
applied to an order book, with the time spent in each stage measured. The format
is an unsigned sequence number, a one-byte type, and an order id, price, and
size, all big-endian. The sequencer flags a gap rather than applying it, which is
how a lost multicast packet is caught.
"""

from __future__ import annotations

import struct
from dataclasses import dataclass

_HEADER = struct.Struct('>IBIII')  # seq, type, order_id, price, size
_PAYLOAD_LEN = _HEADER.size


@dataclass(frozen=True)
class Message:
    seq: int
    kind: str  # 'A' add, 'E' execute, 'X' cancel
    order_id: int
    price: int
    size: int


def encode_message(seq: int, kind: str, order_id: int, price: int, size: int) -> bytes:
    """Encode one message as a length-prefixed frame."""
    assert len(kind) == 1
    payload = _HEADER.pack(seq, ord(kind), order_id, price, size)
    return struct.pack('>H', len(payload)) + payload


def decode_stream(buf: bytes) -> list[Message]:
    """Decode a whole length-prefixed stream in one pass."""
    out: list[Message] = []
    i = 0
    while i + 2 <= len(buf):
        (length,) = struct.unpack_from('>H', buf, i)
        i += 2
        if i + length > len(buf):
            break
        seq, kind, order_id, price, size = _HEADER.unpack_from(buf, i)
        out.append(Message(seq, chr(kind), order_id, price, size))
        i += length
    return out


class Sequencer:
    """Tracks the next expected sequence number and records any gap."""

    def __init__(self) -> None:
        self.expected = 1
        self.gaps: list[tuple[int, int]] = []

    def check(self, seq: int) -> str:
        """Return 'ok', 'gap', or 'duplicate' for this sequence number."""
        if seq == self.expected:
            self.expected += 1
            return 'ok'
        if seq > self.expected:
            self.gaps.append((self.expected, seq - 1))
            self.expected = seq + 1
            return 'gap'
        return 'duplicate'


class OrderBook:
    """The resting orders, keyed by order id."""

    def __init__(self) -> None:
        self.orders: dict[int, list[int]] = {}  # order_id -> [price, size]

    def apply(self, m: Message) -> None:
        if m.kind == 'A':
            self.orders[m.order_id] = [m.price, m.size]
        elif m.kind == 'E':
            resting = self.orders.get(m.order_id)
            if resting is not None:
                resting[1] -= m.size
                if resting[1] <= 0:
                    del self.orders[m.order_id]
        elif m.kind == 'X':
            self.orders.pop(m.order_id, None)

    def __len__(self) -> int:
        return len(self.orders)


def process_stream(
    buf: bytes, book: OrderBook, seq: Sequencer, clock
) -> dict[str, int]:
    """Run a stream through decode, sequencing, and book update, timing each stage.

    ``clock`` is any zero-argument callable returning nanoseconds. A gap is
    detected and skipped, never applied.
    """
    times = {'decode': 0, 'sequencer': 0, 'update': 0}

    t = clock()
    msgs = decode_stream(buf)
    times['decode'] = clock() - t

    for m in msgs:
        t = clock()
        status = seq.check(m.seq)
        times['sequencer'] += clock() - t
        if status != 'ok':
            continue
        t = clock()
        book.apply(m)
        times['update'] += clock() - t

    return times
