"""Demo for lab 20: run a message stream through the feed handler and report the
per-stage time.

Run it with ``python demo.py``. A stream of add, execute, and cancel messages is
decoded, sequenced, and applied to the book with a real monotonic clock around
each stage, and the totals are printed. Then a stream with a deliberate gap shows
the gap detection and the skipped message.
"""

from __future__ import annotations

import time

from feed import OrderBook, Sequencer, encode_message, process_stream


def build_stream(n: int) -> bytes:
    """A stream of adds, executes, and cancels, in sequence."""
    buf = b''
    seq = 1
    for i in range(n):
        oid = 1000 + i
        if i % 3 == 0:
            buf += encode_message(seq, 'A', oid, 1_000 + i, 50)
        elif i % 3 == 1:
            buf += encode_message(seq, 'A', oid, 1_000 + i, 50)
            seq += 1
            buf += encode_message(seq, 'E', oid, 0, 20)
        else:
            buf += encode_message(seq, 'A', oid, 1_000 + i, 50)
            seq += 1
            buf += encode_message(seq, 'X', oid, 0, 0)
        seq += 1
    return buf


def main() -> None:
    n = 30_000
    buf = build_stream(n)
    print(f"stream: {n} logical orders, {len(buf)} bytes on the wire")

    book = OrderBook()
    seq = Sequencer()
    times = process_stream(buf, book, seq, time.perf_counter_ns)
    total = times['decode'] + times['sequencer'] + times['update']
    print("\nper-stage totals over the whole stream")
    print(f"  decode    {times['decode']:>12,} ns")
    print(f"  sequencer {times['sequencer']:>12,} ns")
    print(f"  update    {times['update']:>12,} ns")
    print(f"  total     {total:>12,} ns")
    print(f"  resting orders in the book: {len(book)}")

    print("\nnow a stream with a deliberate gap")
    gap = b''
    gap += encode_message(1, 'A', 100, 1_000, 50)
    gap += encode_message(3, 'A', 300, 1_030, 10)  # 2 is missing
    book2 = OrderBook()
    seq2 = Sequencer()
    process_stream(gap, book2, seq2, time.perf_counter_ns)
    print(f"  gaps detected: {seq2.gaps}")
    print(f"  orders applied: {sorted(book2.orders)} (300 skipped, it was out of sequence)")


if __name__ == "__main__":
    main()
