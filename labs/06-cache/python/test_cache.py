"""Pin the cache accounting to traces whose hit and miss counts are worked out by
hand, so the simulator is checked and not just printed."""

from cache import Cache, looping, sequential


def test_direct_mapped_conflicts_but_a_wider_cache_absorbs():
    trace = [(i % 2) * 32 for i in range(6)]

    direct = Cache(16, 1, 16)  # one set, one way
    direct.run(trace)
    assert direct.hits == 0
    assert direct.misses == 6

    two_way = Cache(32, 2, 16)  # one set, two ways
    two_way.run(trace)
    assert two_way.hits == 4
    assert two_way.misses == 2


def test_sequential_trace_hits_on_the_second_read_of_a_line():
    trace = sequential(4, 16, 2)
    assert trace == [0, 4, 16, 20, 32, 36, 48, 52]

    cache = Cache(64, 1, 16)
    cache.run(trace)
    assert cache.hits == 4
    assert cache.misses == 4
    assert cache.num_sets == 4


def test_lru_evicts_the_least_recently_used_line():
    cache = Cache(32, 2, 16)
    out = cache.run([0, 16, 0, 32, 0])

    assert sum(1 for a in out if a.hit) == 2
    assert cache.hits == 2
    assert cache.misses == 3
    assert out[4].hit  # only holds if 16, not 0, was evicted


def test_hit_rate_is_hits_over_accesses():
    cache = Cache(64, 1, 16)
    cache.run(sequential(4, 16, 2))
    assert cache.accesses() == 8
    assert abs(cache.hit_rate() - 0.5) < 1e-12


def test_a_loop_fits_once_the_cache_holds_the_region():
    trace = looping(4, 16, 6)  # 24 accesses over 4 lines

    fits = Cache(64, 1, 16)  # four sets hold the four lines
    fits.run(trace)
    assert fits.misses == 4
    assert fits.hits == 20

    small = Cache(32, 1, 16)  # two sets, so the four lines collide
    small.run(trace)
    assert small.misses == 24
    assert small.hits == 0
