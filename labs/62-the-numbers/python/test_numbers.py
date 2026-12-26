"""Tests for lab 52: the numbers."""

from numbers import LATENCY_NS, littles_law, path_latency, percentile, queue_wait


def test_path_latency_sums_the_rungs():
    assert path_latency(["l1"]) == 1
    assert path_latency(["l1", "dram"]) == 101
    assert path_latency(["dram", "dc_rtt"]) == 500_100
    assert path_latency(["l1", "l2", "l3"]) == 20


def test_percentile_nearest_rank():
    s = [float(i) for i in range(1, 101)]  # 1..100
    assert percentile(s, 0.5) == 51
    assert percentile(s, 0.99) == 100
    assert percentile(s, 0.0) == 1
    assert percentile(s, 1.0) == 100


def test_littles_law():
    # 1000 requests a second, each in the system for 0.05 s -> 50 in flight.
    assert littles_law(1000, 0.05) == 50


def test_queue_wait_grows_as_utilization_nears_one():
    assert queue_wait(1.0, 0.0) == 0
    assert abs(queue_wait(1.0, 0.5) - 1.0) < 1e-9
    assert abs(queue_wait(1.0, 0.9) - 9.0) < 1e-9
    # Non-linear: the last ten percent of headroom costs far more than the first.
    assert queue_wait(1.0, 0.99) > 10 * queue_wait(1.0, 0.9)


def test_rungs_are_ordered():
    ordered = [LATENCY_NS[k] for k in ("l1", "l2", "l3", "dram", "ssd", "dc_rtt", "wan_rtt")]
    assert ordered == sorted(ordered)
