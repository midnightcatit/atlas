"""Lab 29: a Bluetooth Low Energy connection interval model, in Python.

A BLE link is a schedule, not a pipe. Both sides agree on a connection interval, wake
at each connection event, exchange a small packet each way, and sleep in between. This
lab turns that schedule into the two numbers an application feels: the goodput, from
how many packets fit in an event, and the latency, from how long it waits for the next.
"""

from __future__ import annotations

MIN_INTERVAL_US = 7_500
MAX_INTERVAL_US = 4_000_000
INTERVAL_STEP_US = 1_250
DEFAULT_PAYLOAD = 20
DLE_PAYLOAD = 251
PACKET_OVERHEAD = 10
EVENT_OVERHEAD_US = 150.0


def valid_interval(us: int) -> bool:
    """Whether an interval is one the standard allows: in range and on the step."""
    return MIN_INTERVAL_US <= us <= MAX_INTERVAL_US and us % INTERVAL_STEP_US == 0


def packet_time_us(payload: int, phy_mbps: float) -> float:
    """Air time of one packet in microseconds, overhead included."""
    return ((payload + PACKET_OVERHEAD) * 8.0) / phy_mbps


def packets_per_event(payload: int, interval_us: int, phy_mbps: float) -> int:
    """Packets per connection event, a poll and a reply counting as two packet times."""
    budget = interval_us - EVENT_OVERHEAD_US
    n = int(budget // (2.0 * packet_time_us(payload, phy_mbps)))
    return n if n >= 1 else 1


def throughput_kbps(payload: int, interval_us: int, phy_mbps: float) -> float:
    """Goodput in kilobits per second for a payload, an interval, and a rate."""
    packets = packets_per_event(payload, interval_us, phy_mbps)
    return (packets * payload * 8.0) / (interval_us / 1_000_000.0) / 1000.0


def latency_us(interval_us: int, slave_latency: int) -> int:
    """The wait for one exchange: interval times (slave latency + 1)."""
    return interval_us * (slave_latency + 1)
