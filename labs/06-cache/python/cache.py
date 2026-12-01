"""Lab 06: a set-associative cache simulator with LRU replacement, in Python.

A cache is a number of sets; each set holds a fixed number of lines. An address is
cut into a tag, an index, and an offset. The index picks the set, the tag is
compared against the lines already in that set, and a full set evicts its least
recently used line. Run an address trace through it and count the hits.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class Access:
    """What happened on a single access, for tracing and tests."""

    hit: bool
    set: int
    tag: int


class Cache:
    """A set-associative cache with LRU replacement."""

    def __init__(self, size_bytes: int, ways: int, line_bytes: int) -> None:
        assert ways >= 1, 'associativity must be at least one'
        assert line_bytes >= 1, 'line size must be at least one byte'
        total_lines = size_bytes // line_bytes
        assert total_lines >= ways, 'cache too small for the requested associativity'
        self.ways = ways
        self.line_bytes = line_bytes
        self.num_sets = total_lines // ways
        # Each line is a mutable triple: [valid, tag, last_used].
        self.sets = [[[False, 0, 0] for _ in range(ways)] for _ in range(self.num_sets)]
        self.tick = 0
        self.hits = 0
        self.misses = 0

    def accesses(self) -> int:
        return self.hits + self.misses

    def hit_rate(self) -> float:
        total = self.accesses()
        return self.hits / total if total else 0.0

    def access(self, addr: int) -> Access:
        """Read one byte address, update the cache, and return the outcome."""
        self.tick += 1
        block = addr // self.line_bytes
        set_idx = block % self.num_sets
        tag = block // self.num_sets
        slots = self.sets[set_idx]

        for line in slots:
            if line[0] and line[1] == tag:
                line[2] = self.tick
                self.hits += 1
                return Access(True, set_idx, tag)

        empty = next((line for line in slots if not line[0]), None)
        if empty is not None:
            empty[0], empty[1], empty[2] = True, tag, self.tick
        else:
            # Every way is full, so the line untouched for the longest leaves.
            victim = min(range(len(slots)), key=lambda i: slots[i][2])
            slots[victim][0], slots[victim][1], slots[victim][2] = True, tag, self.tick

        self.misses += 1
        return Access(False, set_idx, tag)

    def run(self, trace: list[int]) -> list[Access]:
        return [self.access(addr) for addr in trace]

    def reset(self) -> None:
        for slots in self.sets:
            for line in slots:
                line[0], line[1], line[2] = False, 0, 0
        self.tick = 0
        self.hits = 0
        self.misses = 0


def sequential(lines: int, line_bytes: int, per_line: int) -> list[int]:
    """Read forward through ``lines`` lines, visiting each line ``per_line`` times."""
    return [(i // per_line) * line_bytes + (i % per_line) * 4 for i in range(lines * per_line)]


def strided(count: int, stride: int) -> list[int]:
    """Step by a fixed stride, ``count`` times."""
    return [i * stride for i in range(count)]


def looping(region: int, line_bytes: int, repeats: int) -> list[int]:
    """Loop over a region of ``region`` lines, ``repeats`` times."""
    return [i * line_bytes for _ in range(repeats) for i in range(region)]


def thrash(sets: int, line_bytes: int, count: int) -> list[int]:
    """Two addresses that share a set but differ in tag, alternating ``count`` times."""
    return [(i % 2) * sets * line_bytes for i in range(count)]
