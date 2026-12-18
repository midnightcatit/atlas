"""Lab 43: a cold-start versus idle-cost model for the three compute shapes.

Each shape has an idle cost, paid whether or not traffic arrives, and a
per-request cost, paid per request. The always-on shape is all idle and no
per-request term; the serverless shape is the reverse. Where two shapes cost the
same is a request count you can compute. The cold-start model turns an arrival
rate and a keep-alive window into the fraction of requests that pay the cold
penalty, so the average latency depends on the traffic pattern, not just the
platform.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class Shape:
    """One compute shape: an idle cost a month and a cost per request."""

    name: str
    idle_per_month: float
    per_request: float

    def monthly_cost(self, requests: float) -> float:
        """The cost of this shape for a given number of requests a month."""
        if requests < 0:
            raise ValueError('requests cannot be negative')
        return self.idle_per_month + self.per_request * requests


def crossover_requests(a: Shape, b: Shape) -> float:
    """The monthly request count where two shapes cost the same.

    Solves ``a.idle + a.per * n == b.idle + b.per * n`` for n. Two shapes with
    the same per-request cost never cross, and the shapes must not be identical.
    """
    denom = a.per_request - b.per_request
    if denom == 0:
        raise ValueError('the shapes never cross: they have the same per-request cost')
    return (b.idle_per_month - a.idle_per_month) / denom


def avg_latency_ms(cold_ms: float, warm_ms: float, cold_fraction: float) -> float:
    """Average request latency, given the fraction that pay a cold start."""
    if not 0.0 <= cold_fraction <= 1.0:
        raise ValueError('cold_fraction is a probability between 0 and 1')
    return cold_fraction * cold_ms + (1.0 - cold_fraction) * warm_ms


def cold_fraction_from_gap(rate_per_minute: float, keep_alive_minutes: float) -> float:
    """The fraction of requests that arrive after a gap longer than keep-alive.

    With arrivals spread out, the chance the next request comes after more than
    ``keep_alive`` is ``exp(-rate * keep_alive)``, which is the chance the warm
    copy has been reclaimed and the request pays a cold start.
    """
    if rate_per_minute < 0 or keep_alive_minutes < 0:
        raise ValueError('rate and keep-alive cannot be negative')
    return math.exp(-rate_per_minute * keep_alive_minutes)
