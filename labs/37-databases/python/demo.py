"""Run a scan and an index lookup over the same table, so the comparison counts and
the plan choice are numbers and not claims."""

from engine import AGE, Row, SortedIndex, Table, execute, index_helps


def sample() -> Table:
    return Table(
        [
            Row(1, 'ada', 30),
            Row(2, 'bob', 25),
            Row(3, 'cy', 30),
            Row(4, 'dee', 41),
            Row(5, 'eve', 30),
        ]
    )


def large() -> Table:
    return Table([Row(i, 'x', i % 50) for i in range(1000)])


def main() -> None:
    t = sample()
    idx = SortedIndex.build(t, AGE)
    print('small table, five rows, query age == 30')
    print(f'  index order (row offsets by age): {idx.order_list()}')
    scan_hits, scan_cmp = t.scan_eq(AGE, 30)
    idx_hits, idx_cmp = idx.lookup(t, 30)
    print(f'  scan  -> rows {scan_hits}, {scan_cmp} comparisons')
    print(f'  index -> rows {idx_hits}, {idx_cmp} comparisons')
    print(f'  planner (estimate 3 of 5): {execute(t, idx, 30, 3)[0]}')

    big = large()
    bidx = SortedIndex.build(big, AGE)
    print('\nlarge table, 1000 rows, query age == 7')
    scan_hits, scan_cmp = big.scan_eq(AGE, 7)
    idx_hits, idx_cmp = bidx.lookup(big, 7)
    print(f'  scan  -> {len(scan_hits)} rows, {scan_cmp} comparisons')
    print(f'  index -> {len(idx_hits)} rows, {idx_cmp} comparisons')
    print(f'  index_helps(1000, 20): {index_helps(1000, 20)}')
    print(f'  planner (estimate 20 of 1000): {execute(big, bidx, 7, 20)[0]}')


if __name__ == '__main__':
    main()
