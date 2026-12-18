"""Lab 52: the numbers. A latency model, percentiles, and Little's law."""

from __future__ import annotations

# Order-of-magnitude latencies in nanoseconds. Illustrative, not a datasheet.
LATENCY_NS = {
    "l1": 1,
    "l2": 4,
    "l3": 15,
    "dram": 100,
    "ssd": 100_000,
    "dc_rtt": 500_000,
    "wan_rtt": 150_000_000,
}


def path_latency(steps: list[str]) -> int:
    """Sum the latency of a path given as rung names."""
    return sum(LATENCY_NS[s] for s in steps)


def percentile(sample: list[float], p: float) -> float:
    """The p-th percentile (0..1) of a sample, nearest-rank."""
    if not sample:
        raise ValueError("empty sample")
    ordered = sorted(sample)
    k = max(0, min(len(ordered) - 1, int(p * len(ordered))))
    return ordered[k]


def littles_law(rate_per_sec: float, time_in_system_sec: float) -> float:
    """Little's law: items in the system = arrival rate x time in the system."""
    return rate_per_sec * time_in_system_sec


def queue_wait(service_sec: float, utilization: float) -> float:
    """M/M/1 expected wait, for the shape of the curve as utilization nears 1."""
    if not 0 <= utilization < 1:
        raise ValueError("utilization must be in [0, 1)")
    return service_sec * utilization / (1 - utilization)
