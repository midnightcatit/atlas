"""Lab 15: a cache-effect and false-sharing benchmark harness, in Python.

Two things the module claims are made into code here. The stride model counts the
distinct cache lines a strided walk touches and divides by the number of accesses, so
the cliff at the line size is a number a test can pin. The sharded counter keeps one
slot per thread so no two threads share a counter, and the timer helper reports a
median and a high percentile instead of a single run.
"""

from __future__ import annotations

import threading
from dataclasses import dataclass

CACHE_LINE = 64
ELEMENT_BYTES = 8


def lines_touched(stride: int, length: int, line_elems: int) -> int:
    """The distinct cache lines a walk touches, stepping by stride."""
    assert stride >= 1, 'stride must be at least one'
    lines = set()
    i = 0
    while i < length:
        lines.add(i // line_elems)
        i += stride
    return len(lines)


def accesses(stride: int, length: int) -> int:
    """How many accesses a walk makes, which is ceiling(length / stride)."""
    if length == 0:
        return 0
    return -(-length // stride)


def lines_per_access(stride: int, length: int, line_elems: int) -> float:
    """Cache lines touched per access. A stride at the line size touches a fresh one."""
    a = accesses(stride, length)
    return 0.0 if a == 0 else lines_touched(stride, length, line_elems) / a


def stride_sweep(length: int, line_elems: int, strides: list[int]) -> list[tuple[int, float]]:
    """Run the model over a set of strides, as a sweep harness would."""
    return [(s, lines_per_access(s, length, line_elems)) for s in strides]


class ShardedCounter:
    """A counter sharded one slot per thread, summed only on read.

    Each slot would be padded to a full cache line in a program where the threads
    truly run in parallel; here the slot width is reported rather than allocated.
    """

    def __init__(self, shards: int) -> None:
        assert shards >= 1, 'need at least one shard'
        self._slots = [0] * shards
        self._locks = [threading.Lock() for _ in range(shards)]

    def add(self, shard: int, value: int) -> None:
        i = shard % len(self._slots)
        with self._locks[i]:
            self._slots[i] += value

    def sum(self) -> int:
        return sum(self._slots)

    def slot_bytes(self) -> int:
        """How many bytes a slot occupies once padded to a cache line."""
        return CACHE_LINE


@dataclass
class Stats:
    median: int
    p99: int


def summarize(samples: list[int]) -> Stats:
    """Sort the samples and report the median and the 99th percentile."""
    assert samples, 'need at least one sample'
    ordered = sorted(samples)
    n = len(ordered)
    median = ordered[n // 2]
    idx = min(-(-(n * 99) // 100) - 1, n - 1)
    return Stats(median=median, p99=ordered[idx])


def hammer_sharded(counter: ShardedCounter, threads: int, per_thread: int) -> None:
    """Each thread owns one shard, so no two threads touch the same counter."""
    workers = [
        threading.Thread(target=counter.add, args=(shard, per_thread)) for shard in range(threads)
    ]
    for w in workers:
        w.start()
    for w in workers:
        w.join()
