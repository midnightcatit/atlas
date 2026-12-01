"""Lab 19: a batching model for an accelerator and a pipeline stage model.

An accelerator pays a fixed launch cost once per batch and a small per-item cost,
so the fixed overhead is shared across the batch and the per-item overhead falls
as the batch grows. A hardware pipeline instead pays a fixed per-stage latency for
every item, which is what makes its latency deterministic.
"""

from __future__ import annotations

import math


def batch_count(items: int, batch_size: int) -> int:
    """How many fixed-size batches a stream of ``items`` needs. Zero is zero."""
    if batch_size <= 0:
        raise ValueError("batch size must be positive")
    if items <= 0:
        return 0
    return math.ceil(items / batch_size)


def total_time_us(items: int, batch_size: int, launch_us: float, per_item_us: float) -> float:
    """Total time for ``items`` in batches, launch paid once per batch."""
    return batch_count(items, batch_size) * launch_us + items * per_item_us


def throughput(items: int, total_time_us: float) -> float:
    """Items per microsecond over a total time. Zero when the time is zero."""
    return items / total_time_us if total_time_us else 0.0


def per_item_overhead_us(batch_size: int, launch_us: float) -> float:
    """The launch cost each item carries in a batch of this size."""
    if batch_size <= 0:
        raise ValueError("batch size must be positive")
    return launch_us / batch_size


def pipeline_latency_us(stages: list[float]) -> float:
    """The fixed latency of a pipeline: the sum of its stage latencies."""
    return sum(stages)
