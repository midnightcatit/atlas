"""Lab 45: a hop-latency model across a VPC.

A request is a sum of hops, and the hops are not equal. Same-zone is the floor,
a load balancer and a NAT gateway add processing, and a cross-region or
cross-ocean leg is the large term set by distance. A cache hit answers at the
edge and skips the origin hops entirely, which is the value of the edge as a
difference you can compute. The point of adding the hops is to find the largest
one, which is almost never the one you would guess.
"""

from __future__ import annotations

from dataclasses import dataclass

# Typical and illustrative one-way or round-trip costs in microseconds. These
# are order-of-magnitude figures for the shape of a path, not a measurement.
SAME_ZONE_US = 300
CROSS_ZONE_US = 800
LOAD_BALANCER_US = 1000
NAT_GATEWAY_US = 500
TLS_HANDSHAKE_US = 30_000
CROSS_REGION_US = 30_000
CROSS_OCEAN_US = 110_000


@dataclass(frozen=True)
class Hop:
    """One hop on a path, with its cost in microseconds."""

    name: str
    latency_us: float

    def __post_init__(self) -> None:
        if self.latency_us < 0:
            raise ValueError('a hop latency cannot be negative')


def path_latency_us(hops: list[Hop]) -> float:
    """The total latency of a path, the sum of its hops."""
    return sum(h.latency_us for h in hops)


def slowest_hop(hops: list[Hop]) -> Hop:
    """The hop that contributes the most, the one worth attacking first."""
    if not hops:
        raise ValueError('a path needs at least one hop')
    return max(hops, key=lambda h: h.latency_us)


def cache_saving_us(full_path: list[Hop], edge_us: float) -> float:
    """How much a cache hit saves by answering at the edge.

    A hit answers at the edge and skips the origin hops, so the saving is the
    full path minus the edge cost.
    """
    return path_latency_us(full_path) - edge_us


def faster_path(a: list[Hop], b: list[Hop]) -> str:
    """Which of two placements is faster, by the sum of its hops.

    Returns 'a', 'b', or 'tie'. The names of the hops do not matter, only their
    costs.
    """
    la, lb = path_latency_us(a), path_latency_us(b)
    if la < lb:
        return 'a'
    if lb < la:
        return 'b'
    return 'tie'
