"""Lab 37: a tiny query engine over rows, with and without an index.

A table holds rows. A sequential scan reads every row and keeps the ones that
match, which costs one comparison per row. A sorted index holds the row offsets in
key order, so an equality lookup binary-searches to the first match and walks the
equal keys, which costs a handful of comparisons plus the matches. A small planner
rule chooses between them from an estimate of how many rows will match, which is
why the plan, not the query text, decides the cost.
"""

from __future__ import annotations

from dataclasses import dataclass

ID = 'id'
AGE = 'age'

SEQ_SCAN = 'seq_scan'
INDEX_SCAN = 'index_scan'


@dataclass(frozen=True)
class Row:
    """One record: a key, a name, and a number to filter on."""

    id: int
    name: str
    age: int


def key(row: Row, col: str) -> int:
    """The value of a row in the column the query names."""
    return row.id if col == ID else row.age


class Table:
    """A table: a list of rows, in insertion order."""

    def __init__(self, rows: list[Row]) -> None:
        self.rows = list(rows)

    def __len__(self) -> int:
        return len(self.rows)

    def scan_eq(self, col: str, value: int) -> tuple[list[int], int]:
        """Read every row, keep the matches, count one comparison per row."""
        hits: list[int] = []
        comparisons = 0
        for i, row in enumerate(self.rows):
            comparisons += 1
            if key(row, col) == value:
                hits.append(i)
        return hits, comparisons


class SortedIndex:
    """A sorted index over one column: the row offsets, ordered by that column's key."""

    def __init__(self, col: str, order: list[int]) -> None:
        self.col = col
        self.order = order

    @classmethod
    def build(cls, table: Table, col: str) -> 'SortedIndex':
        """Build the index by sorting row offsets by key. Python's sort is stable,
        so rows with equal keys stay in table order and a lookup matches a scan."""
        order = sorted(range(len(table.rows)), key=lambda i: key(table.rows[i], col))
        return cls(col, order)

    def __len__(self) -> int:
        return len(self.order)

    def order_list(self) -> list[int]:
        return list(self.order)

    def lookup(self, table: Table, value: int) -> tuple[list[int], int]:
        """Binary search for the first key not less than value, then walk the equal
        keys. Every key comparison is counted, including the ones that end it."""
        lo, hi = 0, len(self.order)
        comparisons = 0
        while lo < hi:
            comparisons += 1
            mid = (lo + hi) // 2
            if key(table.rows[self.order[mid]], self.col) < value:
                lo = mid + 1
            else:
                hi = mid

        hits: list[int] = []
        i = lo
        while i < len(self.order):
            comparisons += 1
            if key(table.rows[self.order[i]], self.col) == value:
                hits.append(self.order[i])
                i += 1
            else:
                break
        return hits, comparisons


def index_helps(rows: int, estimate_match: int) -> bool:
    """A crude planner rule: the index wins when the estimate is a small fraction of
    the table. The quarter is illustrative; a real planner compares actual costs."""
    return estimate_match * 4 < rows


def execute(
    table: Table, index: SortedIndex, value: int, estimate_match: int
) -> tuple[str, list[int], int]:
    """Choose a plan from the estimate and run it."""
    if index_helps(len(table.rows), estimate_match):
        hits, comparisons = index.lookup(table, value)
        return INDEX_SCAN, hits, comparisons
    hits, comparisons = table.scan_eq(index.col, value)
    return SEQ_SCAN, hits, comparisons
