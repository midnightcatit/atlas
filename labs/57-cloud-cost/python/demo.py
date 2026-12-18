"""Print a monthly bill, rank the lines, isolate the waste, and run one what-if, so the
egress and idle spend are numbers you can point at."""

from cost import CostModel


def money(v: float) -> str:
    return f'${v:,.0f}'


def main() -> None:
    m = CostModel(
        storage_gb=1000.0,
        storage_price=0.02,
        egress_gb=5000.0,
        egress_price=0.09,
        instances=4,
        hours=720.0,
        instance_price=0.20,
        utilization=0.4,
        requests=50_000_000,
        request_price=0.20,
    )

    print(f'total monthly bill: {money(m.total())}\n')
    print('lines, largest first:')
    for li in m.ranked():
        print(f'  {li.name:<10}{money(li.cost):>10}')

    print('\nthe two invisible costs:')
    for li in m.waste():
        share = li.cost / m.total() * 100
        print(f'  {li.name:<10}{money(li.cost):>10}   {share:.0f}% of the bill')

    print('\nwhat-if: move the objects to a store with no egress charge')
    print(f'  {money(m.total())} -> {money(m.without_egress())}')
    print('\nwhat-if: raise utilization to 0.8 by right-sizing')
    print(f'  idle falls from {money(m.idle())} to {money(m.compute() * 0.2)}')


if __name__ == '__main__':
    main()
