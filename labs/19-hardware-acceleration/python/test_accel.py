"""Pin the batching model to values worked out by hand, and confirm the launch is
paid once per batch and never per item. Standard library only."""

from accel import (
    batch_count,
    per_item_overhead_us,
    pipeline_latency_us,
    throughput,
    total_time_us,
)


def test_batch_count_rounds_up():
    assert batch_count(0, 8) == 0
    assert batch_count(1, 8) == 1
    assert batch_count(8, 8) == 1
    assert batch_count(9, 8) == 2
    assert batch_count(64, 8) == 8


def test_total_time_is_launch_per_batch_plus_per_item():
    # 20 items in batches of 8 is 3 batches; 3 launches plus 20 item costs.
    t = total_time_us(20, 8, 5.0, 0.05)
    expected = 3.0 * 5.0 + 20.0 * 0.05
    assert abs(t - expected) < 1e-9


def test_the_launch_is_paid_once_per_batch_not_per_item():
    batched = total_time_us(32, 32, 5.0, 0.0)
    single = total_time_us(32, 1, 5.0, 0.0)
    assert abs(batched - 5.0) < 1e-9
    assert abs(single - 160.0) < 1e-9


def test_per_item_overhead_falls_as_the_batch_grows():
    assert per_item_overhead_us(64, 5.0) < per_item_overhead_us(1, 5.0)
    assert abs(per_item_overhead_us(64, 5.0) - 5.0 / 64.0) < 1e-9


def test_throughput_rises_with_a_larger_batch():
    n = 4096
    small = throughput(n, total_time_us(n, 1, 5.0, 0.05))
    large = throughput(n, total_time_us(n, 256, 5.0, 0.05))
    assert large > small, "throughput should rise with the batch"


def test_a_pipeline_latency_is_the_sum_of_its_stages():
    assert abs(pipeline_latency_us([0.05, 0.08, 0.12, 0.03]) - 0.28) < 1e-9
