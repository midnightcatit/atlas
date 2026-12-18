"""Pin the query results to rows worked out by hand, and the index cost to the
comparisons it actually spends, so the plan choice is checked and not asserted."""

from engine import (
    AGE,
    ID,
    INDEX_SCAN,
    SEQ_SCAN,
    Row,
    SortedIndex,
    Table,
    execute,
    index_helps,
)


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


def test_a_scan_returns_the_matching_rows():
    t = sample()
    assert t.scan_eq(AGE, 30) == ([0, 2, 4], 5)
    assert t.scan_eq(ID, 3) == ([2], 5)
    assert t.scan_eq(AGE, 99) == ([], 5)


def test_the_index_orders_rows_by_key():
    t = sample()
    idx = SortedIndex.build(t, AGE)
    # Ages are 30, 25, 30, 41, 30, so by age the order is rows 1, 0, 2, 4, 3.
    assert idx.order_list() == [1, 0, 2, 4, 3]


def test_the_index_returns_the_same_rows_as_the_scan():
    t = sample()
    idx = SortedIndex.build(t, AGE)
    for value in (25, 30, 41, 99):
        scan, _ = t.scan_eq(AGE, value)
        lookup, _ = idx.lookup(t, value)
        assert lookup == scan, f'value {value}'


def test_the_index_touches_fewer_rows_on_a_large_table():
    t = large()
    idx = SortedIndex.build(t, AGE)
    scan_hits, scan_cmp = t.scan_eq(AGE, 7)
    idx_hits, idx_cmp = idx.lookup(t, 7)
    assert idx_hits == scan_hits
    assert scan_cmp == 1000
    assert idx_cmp < scan_cmp, f'index spent {idx_cmp}, scan spent {scan_cmp}'


def test_the_planner_uses_the_index_when_it_is_selective():
    assert index_helps(1000, 20)
    assert not index_helps(5, 3)

    t = sample()
    idx = SortedIndex.build(t, AGE)
    # Three matches out of five rows is not selective, so scan.
    plan, hits, _ = execute(t, idx, 30, 3)
    assert plan == SEQ_SCAN
    assert hits == [0, 2, 4]

    big = large()
    bidx = SortedIndex.build(big, AGE)
    # Twenty matches out of a thousand is selective, so use the index.
    plan, _, comparisons = execute(big, bidx, 7, 20)
    assert plan == INDEX_SCAN
    assert comparisons < 1000
