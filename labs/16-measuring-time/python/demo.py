"""Demo for lab 16: time a small function and describe its latency sample.

Run it with ``python demo.py``. The output shows the reading overhead, then a
summary of a synthetic latency sample built to have a long right tail, so the gap
between the mean and the tail percentiles is visible.
"""

from __future__ import annotations

import random

from timing import MonotonicClock, histogram, summarize


def work(n: int) -> int:
    """A small amount of arithmetic to time."""
    acc = 0
    for i in range(n):
        acc = (acc * 1103515245 + 12345) & 0x7FFFFFFF
    return acc


def measure_reading_overhead(clock: MonotonicClock, rounds: int = 200_000) -> int:
    """The time one pair of clock reads costs, averaged over many rounds."""
    start = clock.now_ns()
    for _ in range(rounds):
        a = clock.now_ns()
        b = clock.now_ns()
        _ = b - a
    end = clock.now_ns()
    return (end - start) // rounds


def synthetic_tail(n: int, seed: int = 7) -> list[int]:
    """A latency sample in nanoseconds with a heavy right tail.

    Most values sit near a fast floor; a small fraction are much larger, the shape
    a real system shows under load. The numbers are illustrative, not measured.
    """
    rng = random.Random(seed)
    out: list[int] = []
    for _ in range(n):
        if rng.random() < 0.995:
            out.append(rng.randint(300, 1_500))
        else:
            out.append(rng.randint(20_000, 200_000))
    return out


def main() -> None:
    clock = MonotonicClock()
    overhead = measure_reading_overhead(clock)
    print(f"one pair of clock reads costs about {overhead} ns")

    start = clock.now_ns()
    work(1_000_000)
    elapsed = clock.elapsed_ns(start)
    print(f"work(1_000_000) took {elapsed} ns")

    sample = synthetic_tail(200_000)
    s = summarize(sample)
    print("\nlatency sample, in nanoseconds")
    print(f"  count {s.count}")
    print(f"  mean  {s.mean:8.1f}   (the average lies)")
    print(f"  p50   {s.p50:8d}")
    print(f"  p90   {s.p90:8d}")
    print(f"  p99   {s.p99:8d}   (what a client notices)")
    print(f"  p99.9 {s.p999:8d}   (the spike that causes an outage)")
    print(f"  max   {s.max:8d}")

    counts = histogram(sample, 10_000)
    print("\nhistogram, 10,000 ns bins")
    for i, c in enumerate(counts[:12]):
        bar = "#" * min(60, c // 200)
        print(f"  {i * 10_000:>7d} ns  {c:>6d} {bar}")


if __name__ == "__main__":
    main()
