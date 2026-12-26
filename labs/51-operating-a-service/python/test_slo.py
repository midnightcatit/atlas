"""Pin the availability, the budget, the burn rate, the percentile, and the alert to
known numbers, so the SLO arithmetic is checked and not asserted."""

from slo import (
    allowed_bad,
    availability,
    budget_remaining,
    burn_rate,
    percentile,
    should_alert,
    summarize,
)


def test_availability():
    assert availability(999, 1000) == 0.999
    assert availability(0, 0) == 1.0


def test_error_budget():
    assert abs(allowed_bad(1000, 0.99) - 10.0) < 1e-9
    assert abs(budget_remaining(1000, 4, 0.99) - 6.0) < 1e-9
    assert abs(budget_remaining(1000, 12, 0.99) + 2.0) < 1e-9


def test_burn_rate():
    # 0.4 percent bad against a 1 percent budget is a burn rate of 0.4.
    assert abs(burn_rate(4, 1000, 0.99) - 0.4) < 1e-12
    assert abs(burn_rate(20, 1000, 0.99) - 2.0) < 1e-12


def test_percentile():
    values = [float(i) for i in range(1, 101)]
    assert percentile(values, 50) == 50.0
    assert percentile(values, 99) == 99.0
    assert percentile([], 99) == 0.0


def test_summarize_golden_signals():
    latencies = [float(i) for i in range(1, 101)]
    s = summarize(latencies, errors=1, window_s=10.0, queue_depth=5.0, capacity=10.0)
    assert s.requests == 100
    assert s.traffic_per_s == 10.0
    assert abs(s.error_rate - 0.01) < 1e-12
    assert s.p50 == 50.0
    assert s.p99 == 99.0
    assert s.saturation == 0.5


def test_the_alert_fires_on_a_burn_rate():
    assert should_alert(2.5)
    assert not should_alert(1.0)
    assert should_alert(2.0)
