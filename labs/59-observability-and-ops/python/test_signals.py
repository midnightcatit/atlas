"""Pin the golden signals, the budget, the burn rate, and the multi-window alert to
known numbers, so the alert logic is checked and not asserted."""

from signals import (
    Sample,
    availability,
    burn_rate,
    error_budget,
    multi_window_alert,
    percentile,
    summarize,
)


def test_availability_and_budget():
    assert availability(999, 1000) == 0.999
    assert availability(0, 0) == 1.0
    assert abs(error_budget(0.99, 1000) - 10.0) < 1e-9


def test_burn_rate():
    # 0.4 percent bad against a 1 percent budget is a burn rate of 0.4.
    assert abs(burn_rate(4, 1000, 0.99) - 0.4) < 1e-12
    assert abs(burn_rate(20, 1000, 0.99) - 2.0) < 1e-12
    assert burn_rate(0, 0, 0.99) == 0.0


def test_percentiles_are_nearest_rank():
    values = [float(i) for i in range(1, 101)]
    assert percentile(values, 50) == 50.0
    assert percentile(values, 99) == 99.0
    assert percentile([], 99) == 0.0


def test_summarize_reports_the_golden_signals():
    samples = [Sample(float(i), ok=True) for i in range(1, 101)]
    samples[0] = Sample(1.0, ok=False)  # one failure
    s = summarize(samples, window_s=10.0, queue_depth=5.0, capacity=10.0)
    assert abs(s.traffic_per_s - 10.0) < 1e-9
    assert abs(s.error_rate - 0.01) < 1e-12
    assert s.p50 == 50.0
    assert s.p99 == 99.0
    assert abs(s.saturation - 0.5) < 1e-12


def test_the_alert_needs_both_windows():
    assert multi_window_alert(2.5, 3.0)  # long and short both hot
    assert not multi_window_alert(2.5, 1.0)  # short window calm: hold off
    assert not multi_window_alert(1.0, 3.0)  # long window calm: hold off
    assert multi_window_alert(2.0, 2.0)  # exactly at the threshold
