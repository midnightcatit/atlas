"""Pin the cost arithmetic and the cold-start model to values worked out by hand,
so both are checked and not just printed."""

from compute_cost import (
    Shape,
    avg_latency_ms,
    cold_fraction_from_gap,
    crossover_requests,
)

SERVERLESS = Shape('serverless', idle_per_month=0.0, per_request=3e-7)
CONTAINER = Shape('container', idle_per_month=20.0, per_request=1e-7)
VM = Shape('vm', idle_per_month=35.0, per_request=0.0)


def test_monthly_cost_is_idle_plus_per_request():
    assert abs(SERVERLESS.monthly_cost(100_000_000) - 30.0) < 1e-9
    assert abs(CONTAINER.monthly_cost(0) - 20.0) < 1e-9


def test_crossover_between_container_and_serverless():
    # (0 - 20) / (1e-7 - 3e-7) = 100,000,000 requests a month
    assert abs(crossover_requests(CONTAINER, SERVERLESS) - 100_000_000) < 1.0


def test_crossover_between_vm_and_container():
    # (20 - 35) / (0 - 1e-7) = 150,000,000 requests a month
    assert abs(crossover_requests(VM, CONTAINER) - 150_000_000) < 1.0


def test_average_latency_weights_cold_and_warm():
    # 0.05 * 300 + 0.95 * 1 = 15.95 ms
    assert abs(avg_latency_ms(300, 1, 0.05) - 15.95) < 1e-9


def test_cold_fraction_falls_as_traffic_rises():
    sparse = cold_fraction_from_gap(1, 5)  # one request a minute, 5 minute keep-alive
    busy = cold_fraction_from_gap(60, 5)
    assert abs(sparse - 0.006737947) < 1e-9
    assert busy < sparse
