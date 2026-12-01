"""Lab 41: an SLO calculator and a model of the golden signals.

An SLO is a target for a service level, and the target is an error budget in
disguise. This module turns good and total requests into an availability, a budget,
and a burn rate, computes latency percentiles, and summarizes a stream of requests
into the four golden signals: traffic, errors, latency, and saturation. The alert
rule is the last piece: fire on a burn rate over a threshold, stay quiet otherwise.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


def availability(good: int, total: int) -> float:
    """The fraction of requests that succeeded."""
    return good / total if total else 1.0


def allowed_bad(total: int, slo: float) -> float:
    """How many of a window's requests the SLO permits to fail."""
    return (1.0 - slo) * total


def budget_remaining(total: int, bad: int, slo: float) -> float:
    """Budget left after this many bad requests. Negative means overspent."""
    return allowed_bad(total, slo) - bad


def burn_rate(bad: int, total: int, slo: float) -> float:
    """How fast the budget is spending: one is steady, ten is ten times the rate."""
    if not total:
        return 0.0
    return (bad / total) / (1.0 - slo)


def percentile(values: list[float], p: float) -> float:
    """Nearest-rank percentile. Empty input gives zero."""
    if not values:
        return 0.0
    ordered = sorted(values)
    rank = math.ceil((p / 100.0) * len(ordered))
    index = min(max(rank - 1, 0), len(ordered) - 1)
    return float(ordered[index])


def should_alert(rate: float, threshold: float = 2.0) -> bool:
    """Fire when the burn rate is at or above the threshold."""
    return rate >= threshold


@dataclass
class Signals:
    requests: int
    traffic_per_s: float
    errors: int
    error_rate: float
    p50: float
    p99: float
    saturation: float


def summarize(
    latencies: list[float],
    errors: int,
    window_s: float,
    queue_depth: float,
    capacity: float,
) -> Signals:
    """Summarize a window into the four golden signals."""
    requests = len(latencies)
    traffic = requests / window_s if window_s else 0.0
    error_rate = errors / requests if requests else 0.0
    saturation = queue_depth / capacity if capacity else 0.0
    return Signals(
        requests=requests,
        traffic_per_s=traffic,
        errors=errors,
        error_rate=error_rate,
        p50=percentile(latencies, 50),
        p99=percentile(latencies, 99),
        saturation=saturation,
    )
