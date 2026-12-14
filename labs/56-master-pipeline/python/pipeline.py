"""Lab 56: the master pipeline. A budget from a bit to a distributed request."""

from __future__ import annotations

# Each stage: a name, the illustrative nanoseconds it adds, and what it hides.
# The order is the line from a bit to a request, not a sort by cost.
STAGES = [
    ("bit", 1, "the analog world"),
    ("gate", 1, "the bit"),
    ("register", 1, "the gate"),
    ("instruction", 2, "the register"),
    ("cache", 1, "DRAM"),
    ("dram", 100, "storage"),
    ("syscall", 300, "the kernel"),
    ("device", 100_000, "persistent storage"),
    ("nic", 5_000, "the wire"),
    ("packet", 50_000, "the frames"),
    ("tcp", 100_000, "the packets"),
    ("service", 1_000_000, "the network"),
    ("database", 2_000_000, "the disk"),
    ("replication", 50_000_000, "many machines"),
    ("consensus", 100_000_000, "disagreement"),
]

STAGE_COST = {name: cost for name, cost, _ in STAGES}
STAGE_HIDES = {name: hides for name, _, hides in STAGES}


def cost_of(stage: str) -> int:
    """The nanoseconds one crossing of `stage` adds."""
    if stage not in STAGE_COST:
        raise KeyError(f"unknown stage: {stage}")
    return STAGE_COST[stage]


def hides_at(stage: str) -> str:
    """What the stage at `stage` hides."""
    if stage not in STAGE_HIDES:
        raise KeyError(f"unknown stage: {stage}")
    return STAGE_HIDES[stage]


def path_budget(stages: list[str]) -> int:
    """Sum the cost of a path given as stage names."""
    return sum(cost_of(s) for s in stages)


def bottleneck(stages: list[str]) -> str:
    """The stage in a path that costs the most: the bottleneck to remove first."""
    if not stages:
        raise ValueError("empty path")
    return max(stages, key=cost_of)


def request_total() -> int:
    """The whole line, a bit to a request."""
    return sum(cost for _, cost, _ in STAGES)


def throughput_per_sec(stages: list[str]) -> float:
    """Operations per second a pipeline allows, set by its slowest stage."""
    if not stages:
        raise ValueError("empty path")
    slowest = max(cost_of(s) for s in stages)
    return 1e9 / slowest


def stage_order() -> list[str]:
    """The stage names in pipeline order, from a bit to a request."""
    return [name for name, _, _ in STAGES]
