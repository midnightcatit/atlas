"""Pin the packet time to the arithmetic, the throughput to rise with a faster
physical layer, the latency to one interval, and an out-of-range interval to a
rejection."""

from ble import (
    DLE_PAYLOAD,
    INTERVAL_STEP_US,
    MAX_INTERVAL_US,
    MIN_INTERVAL_US,
    latency_us,
    packet_time_us,
    packets_per_event,
    throughput_kbps,
    valid_interval,
)


def close(a: float, b: float, tol: float) -> bool:
    return abs(a - b) <= tol


def test_only_legal_intervals_are_accepted():
    assert valid_interval(MIN_INTERVAL_US)
    assert valid_interval(MAX_INTERVAL_US)
    assert valid_interval(30_000)
    assert not valid_interval(MIN_INTERVAL_US - INTERVAL_STEP_US)
    assert not valid_interval(MAX_INTERVAL_US + INTERVAL_STEP_US)
    assert not valid_interval(7_501)


def test_packet_time_counts_the_overhead():
    assert close(packet_time_us(20, 1.0), 240.0, 1e-9)
    assert close(packet_time_us(DLE_PAYLOAD, 2.0), 1044.0, 1e-9)


def test_a_faster_physical_layer_carries_more():
    slow = throughput_kbps(DLE_PAYLOAD, 7_500, 1.0)
    fast = throughput_kbps(DLE_PAYLOAD, 7_500, 2.0)
    assert fast > slow, (slow, fast)
    assert fast > 700.0, fast


def test_the_latency_is_the_interval():
    assert latency_us(7_500, 0) == 7_500
    assert latency_us(30_000, 4) == 150_000


def test_more_packets_fit_in_a_longer_event():
    short = packets_per_event(DLE_PAYLOAD, 7_500, 2.0)
    long_ = packets_per_event(DLE_PAYLOAD, 30_000, 2.0)
    assert long_ > short, (short, long_)
    assert short >= 1


def test_a_longer_interval_lowers_the_overhead_fraction():
    short = throughput_kbps(DLE_PAYLOAD, 7_500, 1.0)
    long_ = throughput_kbps(DLE_PAYLOAD, 30_000, 1.0)
    assert long_ > short, (short, long_)
