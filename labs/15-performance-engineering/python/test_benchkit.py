"""Pin the stride model to counts worked out by hand, the padding to a cache line, and
the percentile helper to a known sample."""

from benchkit import (
    CACHE_LINE,
    ShardedCounter,
    hammer_sharded,
    lines_per_access,
    lines_touched,
    stride_sweep,
    summarize,
)


def test_a_sequential_walk_rides_the_line_for_free():
    assert lines_touched(1, 32, 8) == 4
    assert abs(lines_per_access(1, 32, 8) - 0.125) < 1e-12


def test_a_stride_at_the_line_size_touches_a_fresh_line_every_time():
    assert abs(lines_per_access(8, 32, 8) - 1.0) < 1e-12
    assert abs(lines_per_access(16, 32, 8) - 1.0) < 1e-12
    assert abs(lines_per_access(32, 32, 8) - 1.0) < 1e-12


def test_the_sweep_reports_a_pair_per_stride():
    sweep = stride_sweep(64, 8, [1, 8, 64])
    assert len(sweep) == 3
    assert sweep[0][0] == 1
    assert sweep[0][1] < sweep[1][1]


def test_a_padded_slot_is_a_full_cache_line():
    assert ShardedCounter(2).slot_bytes() == CACHE_LINE


def test_sharded_counters_sum_to_the_exact_total():
    counter = ShardedCounter(4)
    hammer_sharded(counter, 4, 25_000)
    assert counter.sum() == 100_000


def test_summarize_reports_the_median_and_the_tail():
    stats = summarize([5, 1, 4, 2, 3, 100])
    assert stats.median == 4
    assert stats.p99 == 100


def test_summarize_on_an_odd_sample():
    stats = summarize([1, 2, 3, 4, 100])
    assert stats.median == 3
    assert stats.p99 == 100
