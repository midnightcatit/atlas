"""Lab 55: the reasoning method. A back-of-envelope estimator."""

from __future__ import annotations

import math

SECONDS_PER_DAY = 86_400
DAYS_PER_YEAR = 365


def qps(dau: float, actions_per_user_per_day: float) -> float:
    """Average queries per second from daily active users and actions per user."""
    return dau * actions_per_user_per_day / SECONDS_PER_DAY


def peak_qps(avg_qps: float, peak_factor: float = 2.0) -> float:
    """Peak rate from the average, by the factor traffic spikes."""
    return avg_qps * peak_factor


def storage_bytes(rows_per_day: float, bytes_per_row: float, years: float) -> float:
    """Bytes stored over `years` at a steady write rate."""
    return rows_per_day * DAYS_PER_YEAR * years * bytes_per_row


def servers_for(peak_rate: float, capacity_per_server: float) -> int:
    """Number of servers to carry a peak rate, rounded up, at least one."""
    if capacity_per_server <= 0:
        raise ValueError("capacity must be positive")
    return max(1, math.ceil(peak_rate / capacity_per_server))


def read_to_write(reads: float, writes: float) -> float:
    """The read-to-write ratio, which decides where a cache helps."""
    if writes <= 0:
        raise ValueError("writes must be positive")
    return reads / writes
