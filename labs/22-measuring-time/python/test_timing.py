"""Pin the percentile arithmetic to values worked out by hand, and confirm the
clock never reports a duration that goes backwards."""

from timing import MonotonicClock, histogram, percentile, summarize


def test_percentile_uses_nearest_rank_on_a_known_sample():
    # n = 10, so p50 is rank 5, p90 is rank 9, p99 is rank 10.
    sample = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    assert percentile(sample, 0.0) == 1
    assert percentile(sample, 50.0) == 5
    assert percentile(sample, 90.0) == 9
    assert percentile(sample, 99.0) == 10
    assert percentile(sample, 100.0) == 10


def test_percentile_never_decreases_as_p_increases():
    sample = [i * i for i in range(1, 1001)]
    last = 0
    for p in [0.0, 10.0, 25.0, 50.0, 75.0, 90.0, 99.0, 99.9, 100.0]:
        v = percentile(sample, p)
        assert v >= last, "percentile dropped going up in p"
        last = v


def test_percentile_of_a_single_sample_is_that_sample():
    assert percentile([42], 0.0) == 42
    assert percentile([42], 50.0) == 42
    assert percentile([42], 100.0) == 42


def test_histogram_counts_sum_to_the_sample_size():
    sample = list(range(100))
    counts = histogram(sample, 10)
    assert sum(counts) == 100
    assert all(c == 10 for c in counts), f"bins should be evenly filled: {counts}"


def test_summary_separates_the_mean_from_the_tail():
    # Ninety-nine fast samples and one very slow one: the mean stays low, but the
    # maximum and the top percentile expose the tail.
    sample = [100] * 999 + [100_000]
    s = summarize(sample)
    assert s.count == 1000
    assert s.mean < 300.0, f"mean should stay near the fast mass, got {s.mean}"
    assert s.p999 == 100_000
    assert s.max == 100_000


def test_clock_clamps_a_source_that_goes_backwards():
    # A source that hands back a smaller value than the start must not produce a
    # negative duration.
    clock = MonotonicClock(now_ns=lambda: 400)
    assert clock.elapsed_ns(500) == 0


def test_clock_reports_end_minus_start():
    clock = MonotonicClock(now_ns=lambda: 250)
    assert clock.elapsed_ns(100) == 150
