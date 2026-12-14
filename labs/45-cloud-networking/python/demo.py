"""Add up the hops of a few paths and show the cache saving, so the latency of a
placement is a number and not a feeling."""

from hop_latency import (
    CROSS_OCEAN_US,
    CROSS_REGION_US,
    CROSS_ZONE_US,
    LOAD_BALANCER_US,
    NAT_GATEWAY_US,
    SAME_ZONE_US,
    Hop,
    cache_saving_us,
    path_latency_us,
    slowest_hop,
)


def main() -> None:
    paths = {
        'cache hit at the edge': [Hop('edge', SAME_ZONE_US)],
        'origin, same region': [
            Hop('edge', SAME_ZONE_US),
            Hop('load balancer', LOAD_BALANCER_US),
            Hop('app to db, cross zone', CROSS_ZONE_US),
        ],
        'origin, data across region': [
            Hop('edge', SAME_ZONE_US),
            Hop('load balancer', LOAD_BALANCER_US),
            Hop('app to db, cross region', CROSS_REGION_US),
        ],
        'origin, data across ocean': [
            Hop('edge', SAME_ZONE_US),
            Hop('load balancer', LOAD_BALANCER_US),
            Hop('app to db, cross ocean', CROSS_OCEAN_US),
        ],
    }

    print('path latency, microseconds')
    for name, hops in paths.items():
        slow = slowest_hop(hops)
        print(f'  {name:<28} {path_latency_us(hops):>8.0f} µs   slowest hop: {slow.name}')

    full = paths['origin, same region']
    print(f'\ncache hit saving over the same-region origin: {cache_saving_us(full, SAME_ZONE_US):.0f} µs')
    print(f'outbound through a NAT gateway adds {NAT_GATEWAY_US} µs per connection')


if __name__ == '__main__':
    main()
