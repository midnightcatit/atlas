"""Lab 49: a golden-signals model with an SLO burn-rate alert.

Observability is the three signals, and an alert is only as good as the signal it
fires on. This module turns a window of requests into the four golden signals, an SLO
into an error budget, and a burn rate into a multi-window alert that needs both a
short and a long window to fire, so a brief spike does not page anyone.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass
class Sample:
    latency_ms: float
    ok: bool


def availability(good: int, total: int) -> float:
    """The fraction of requests that succeeded."""
    return good / total if total else 1.0


def error_budget(target: float, total: int) -> float:
    """How many of a window's requests the SLO permits to fail."""
    return (1.0 - target) * total


def burn_rate(bad: int, total: int, target: float) -> float:
    """Budget spent per unit of time relative to pace: one is steady, ten is ten times."""
    if not total:
        return 0.0
    return (bad / total) / (1.0 - target)


def percentile(values: list[float], p: float) -> float:
    """Nearest-rank percentile. Empty input gives zero."""
    if not values:
        return 0.0
    ordered = sorted(values)
    rank = math.ceil((p / 100.0) * len(ordered))
    return float(ordered[min(max(rank - 1, 0), len(ordered) - 1)])


@dataclass
class GoldenSignals:
    traffic_per_s: float
    error_rate: float
    p50: float
    p99: float
    saturation: float


def summarize(
    samples: list[Sample], window_s: float, queue_depth: float, capacity: float
) -> GoldenSignals:
    """Summarize a window into the four golden signals."""
    total = len(samples)
    errors = sum(1 for s in samples if not s.ok)
    latencies = [s.latency_ms for s in samples]
    return GoldenSignals(
        traffic_per_s=(total / window_s) if window_s else 0.0,
        error_rate=(errors / total) if total else 0.0,
        p50=percentile(latencies, 50),
        p99=percentile(latencies, 99),
        saturation=(queue_depth / capacity) if capacity else 0.0,
    )


def multi_window_alert(long_rate: float, short_rate: float, threshold: float = 2.0) -> bool:
    """Fire only when both windows burn above the threshold, so a blip does not page."""
    return long_rate >= threshold and short_rate >= threshold
