"""Demo for lab 17: run a producer and a consumer over the ring and show the wrap.

Run it with ``python demo.py``. The producer pushes more values than the ring
holds, the consumer drains them interleaved, and the demo checks that the order is
exactly preserved across every wrap. The ring is single-threaded here, so the
arithmetic is what is on show; the Rust twin runs the two threads for real.
"""

from __future__ import annotations

from ring import RingBuffer


def run(n: int, capacity: int, drain_every: int) -> list[int]:
    """Push 0..n through the ring, draining one value every ``drain_every`` pushes."""
    ring = RingBuffer(capacity)
    out: list[int] = []
    for i in range(n):
        pushed = ring.push(i)
        if not pushed:
            # Full: the producer must wait for the consumer, which is backpressure
            # made visible rather than a silent overwrite.
            while not ring.push(i):
                v = ring.pop()
                if v is not None:
                    out.append(v)
        if (i + 1) % drain_every == 0:
            v = ring.pop()
            if v is not None:
                out.append(v)
    while True:
        v = ring.pop()
        if v is None:
            break
        out.append(v)
    return out


def main() -> None:
    n = 50
    out = run(n=n, capacity=8, drain_every=3)
    print(f"pushed 0..{n - 1} through an 8-slot ring, drained {len(out)} values")
    print(f"first 12 out: {out[:12]}")
    print(f"last 6 out:   {out[-6:]}")
    expected = list(range(n))
    print(f"order preserved across every wrap: {out == expected}")
    print(f"nothing lost: {len(out) == n}")


if __name__ == "__main__":
    main()
