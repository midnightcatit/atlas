"""Lab 54: the abstraction stack. A layered cost model."""

from __future__ import annotations

# Each layer: a name, the illustrative nanoseconds to cross into it, and what it
# hides. The costs are order of magnitude, not a datasheet, and they rise from
# the gates at the bottom to a distributed system at the top.
LAYERS = [
    ("gates", 1, "the physics"),
    ("instruction set", 3, "the gates"),
    ("caches and memory", 100, "where the data lives"),
    ("operating system", 300, "the hardware"),
    ("library and runtime", 1_000, "the operating system calls"),
    ("network stack", 5_000, "the wire"),
    ("service and API", 500_000, "the network"),
    ("distributed system", 2_000_000, "many machines"),
]

LAYER_COST = {name: cost for name, cost, _ in LAYERS}
LAYER_HIDES = {name: hides for name, _, hides in LAYERS}


def cost_of(name: str) -> int:
    """The cost in nanoseconds of one operation that crosses into `name`."""
    if name not in LAYER_COST:
        raise KeyError(f"unknown layer: {name}")
    return LAYER_COST[name]


def hides_at(name: str) -> str:
    """What the layer at `name` hides."""
    if name not in LAYER_HIDES:
        raise KeyError(f"unknown layer: {name}")
    return LAYER_HIDES[name]


def path_cost(steps: list[str]) -> int:
    """Sum the cost of a path given as layer names."""
    return sum(cost_of(s) for s in steps)


def dominant_leak(steps: list[str]) -> str:
    """The step in a path that costs the most: the leak the abstraction hid."""
    if not steps:
        raise ValueError("empty path")
    return max(steps, key=cost_of)


def is_ordered() -> bool:
    """Whether each layer costs at least as much to cross as the one below it."""
    costs = [cost for _, cost, _ in LAYERS]
    return all(costs[i] <= costs[i + 1] for i in range(len(costs) - 1))


def ratio(higher: str, lower: str) -> float:
    """How many times more a crossing at `higher` costs than one at `lower`."""
    return cost_of(higher) / cost_of(lower)
