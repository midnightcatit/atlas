"""Pin the hop sums and the cache saving to values worked out by hand, so both
are checked and not just printed."""

from hop_latency import (
    CROSS_OCEAN_US,
    CROSS_REGION_US,
    CROSS_ZONE_US,
    LOAD_BALANCER_US,
    SAME_ZONE_US,
    Hop,
    cache_saving_us,
    faster_path,
    path_latency_us,
    slowest_hop,
)


def test_a_path_is_the_sum_of_its_hops():
    path = [Hop('same zone', SAME_ZONE_US), Hop('load balancer', LOAD_BALANCER_US), Hop('cross zone', CROSS_ZONE_US)]
    assert path_latency_us(path) == 2100


def test_the_slowest_hop_is_the_one_to_attack():
    path = [Hop('same zone', SAME_ZONE_US), Hop('cross ocean', CROSS_OCEAN_US), Hop('load balancer', LOAD_BALANCER_US)]
    assert slowest_hop(path).name == 'cross ocean'


def test_a_cache_hit_saves_the_origin_hops():
    full = [Hop('edge', SAME_ZONE_US), Hop('load balancer', LOAD_BALANCER_US), Hop('cross zone', CROSS_ZONE_US)]
    assert cache_saving_us(full, SAME_ZONE_US) == 1800


def test_placing_service_and_data_together_wins():
    together = [Hop('same zone to data', SAME_ZONE_US)]
    apart = [Hop('cross region to data', CROSS_REGION_US)]
    assert faster_path(together, apart) == 'a'
    assert faster_path(apart, together) == 'b'


def test_equal_paths_tie():
    a = [Hop('one', SAME_ZONE_US)]
    b = [Hop('two', SAME_ZONE_US)]
    assert faster_path(a, b) == 'tie'
