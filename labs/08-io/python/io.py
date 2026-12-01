"""Lab 08: storage and I/O, in Python.

The same three pieces as the Rust lab: a latency model that adds a per-stage
cost, a disk-scheduling simulator (FCFS, SSTF, SCAN), and a DMA versus
programmed-I/O cost comparison.

Note the file name. `io` is a standard-library module, already loaded when the
interpreter starts, so a plain `import io` here gets the standard library and
not this file. The test and demo files load this one by path for that reason.
"""

from __future__ import annotations

# Illustrative latencies in nanoseconds, of the order in the usual latency
# table and on common hardware. A model, not a datasheet.
L1_NS = 1
DRAM_NS = 100
SSD_NS = 100_000
DC_ROUND_TRIP_NS = 500_000
HDD_NS = 10_000_000
WAN_ROUND_TRIP_NS = 150_000_000


def read_path() -> list[tuple[str, int]]:
    """The read path: the software stages above the device, then the device."""
    return [
        ('application', 0),
        ('syscall', 300),
        ('VFS', 1_000),
        ('block layer', 1_000),
        ('driver', 1_000),
        ('device (SSD)', SSD_NS),
    ]


def total_ns(stages: list[tuple[str, int]]) -> int:
    """Sum the per-stage cost of a path."""
    return sum(ns for _name, ns in stages)


def stage_share(stages: list[tuple[str, int]], name: str) -> float:
    """The share of the total spent in the named stage, 0.0 to 1.0."""
    total = total_ns(stages)
    if total == 0:
        return 0.0
    part = sum(ns for n, ns in stages if n == name)
    return part / total


def movement(a: int, b: int) -> int:
    """Absolute distance between two cylinders."""
    return abs(a - b)


def fcfs(queue: list[int], start: int) -> int:
    """First come, first served: serve the requests in arrival order."""
    cur = start
    total = 0
    for r in queue:
        total += movement(cur, r)
        cur = r
    return total


def sstf(queue: list[int], start: int) -> int:
    """Shortest seek time first: always serve the nearest pending request.

    Ties break toward the earlier request, which keeps the result stable.
    """
    pending = list(queue)
    cur = start
    total = 0
    while pending:
        best = min(range(len(pending)), key=lambda i: movement(cur, pending[i]))
        r = pending.pop(best)
        total += movement(cur, r)
        cur = r
    return total


def scan(queue: list[int], start: int, max_cyl: int, dir_up: bool = True) -> int:
    """SCAN, the elevator.

    Sweep in the chosen direction serving requests, reach the end of the disk,
    then reverse and serve the rest. `max_cyl` is the highest cylinder.
    """
    up = sorted(r for r in queue if r >= start)
    down = sorted((r for r in queue if r < start), reverse=True)
    cur = start
    total = 0
    if dir_up:
        for r in up:
            total += movement(cur, r)
            cur = r
        total += movement(cur, max_cyl)
        cur = max_cyl
        for r in down:
            total += movement(cur, r)
            cur = r
    else:
        for r in down:
            total += movement(cur, r)
            cur = r
        total += movement(cur, 0)
        cur = 0
        for r in up:
            total += movement(cur, r)
            cur = r
    return total


def programmed_io_cpu_ops(num_bytes: int, word: int = 8) -> int:
    """Programmed I/O: the CPU copies each word by hand, two ops per word."""
    words = (num_bytes + word - 1) // word
    return words * 2


# DMA: the CPU programs one small descriptor, then the engine moves the bytes.
DMA_SETUP_OPS = 8


def dma_is_cheaper(num_bytes: int, word: int = 8) -> bool:
    """Whether DMA does less CPU work than programmed I/O for this transfer."""
    return DMA_SETUP_OPS < programmed_io_cpu_ops(num_bytes, word)
