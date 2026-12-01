"""Lab 16: a monotonic clock and a percentile calculation over a latency sample.

Two pieces. A clock wrapper that reads elapsed time from a monotonic source, so a
duration is always real and never negative. And a set of functions that describe
a sample of durations: a percentile by the nearest-rank method, a fixed-width
histogram, and a summary that puts the mean next to the tail.
"""

from __future__ import annotations

import math
import time
from dataclasses import dataclass


class MonotonicClock:
    """A monotonic clock that never reports a duration that goes backwards.

    The source is injectable so the guarantee can be tested without waiting. By
    default it reads ``time.perf_counter_ns``, which is monotonic and high
    resolution.
    """

    def __init__(self, now_ns=None) -> None:
        self._now = now_ns or time.perf_counter_ns

    def now_ns(self) -> int:
        """One reading of the source, in nanoseconds."""
        return self._now()

    def elapsed_ns(self, start_ns: int) -> int:
        """Nanoseconds since ``start_ns``.

        If the source ever hands back a smaller value than the start, the elapsed
        time is clamped to zero rather than allowed to go negative, so a caller
        never sees a duration that runs backwards.
        """
        end = self._now()
        return end - start_ns if end >= start_ns else 0


def _nearest_rank(sorted_sample: list[int], p: float) -> int:
    """The value at rank ``ceil(p/100 * n)``, clamped to the sample ``[1, n]``."""
    n = len(sorted_sample)
    rank = math.ceil(p / 100.0 * n)
    rank = min(max(rank, 1), n)
    return sorted_sample[rank - 1]


def percentile(sample: list[int], p: float) -> int:
    """The percentile of ``sample`` by the nearest-rank method.

    A ``p`` of 0 gives the smallest sample and a ``p`` of 100 the largest. The
    input is not modified.
    """
    if not sample:
        raise ValueError("sample must not be empty")
    return _nearest_rank(sorted(sample), p)


def histogram(sample: list[int], width: int) -> list[int]:
    """Counts per fixed-width bin.

    Bin ``i`` counts the samples in ``[i * width, (i + 1) * width)``. The result
    is long enough to hold the largest sample.
    """
    if width <= 0:
        raise ValueError("bin width must be positive")
    if not sample:
        return []
    bins = max(sample) // width + 1
    counts = [0] * bins
    for v in sample:
        counts[v // width] += 1
    return counts


@dataclass(frozen=True)
class Summary:
    """A one-line description of a latency sample."""

    count: int
    mean: float
    p50: int
    p90: int
    p99: int
    p999: int
    max: int


def summarize(sample: list[int]) -> Summary:
    """Gather the summary statistics for a sample, sorting once."""
    if not sample:
        raise ValueError("sample must not be empty")
    ordered = sorted(sample)
    return Summary(
        count=len(ordered),
        mean=sum(ordered) / len(ordered),
        p50=_nearest_rank(ordered, 50.0),
        p90=_nearest_rank(ordered, 90.0),
        p99=_nearest_rank(ordered, 99.0),
        p999=_nearest_rank(ordered, 99.9),
        max=ordered[-1],
    )
