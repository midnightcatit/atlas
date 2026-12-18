"""Lab 33: count the operations, then confirm the growth the theory predicts.

Every routine returns the number of comparisons it made, so the measurement is
deterministic. Doubling the input and comparing the counts is how the tests check
the claimed complexity without ever looking at the clock.
"""

from __future__ import annotations


def linear_search(items: list[int], target: int) -> tuple[int, int]:
    """Return (index, comparisons). Cost grows with n."""
    comparisons = 0
    for i, value in enumerate(items):
        comparisons += 1
        if value == target:
            return i, comparisons
    return -1, comparisons


def binary_search(items: list[int], target: int) -> tuple[int, int]:
    """Return (index, comparisons) over a sorted list. Cost grows with log n."""
    lo, hi = 0, len(items) - 1
    comparisons = 0
    while lo <= hi:
        mid = (lo + hi) // 2
        comparisons += 1
        if items[mid] == target:
            return mid, comparisons
        if items[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1, comparisons


def insertion_sort(items: list[int]) -> tuple[list[int], int]:
    """Return (sorted list, comparisons). Worst-case cost grows with n squared."""
    a = list(items)
    comparisons = 0
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0:
            comparisons += 1
            if a[j] > key:
                a[j + 1] = a[j]
                j -= 1
            else:
                break
        a[j + 1] = key
    return a, comparisons


def merge_sort(items: list[int]) -> tuple[list[int], int]:
    """Return (sorted list, comparisons). Cost grows with n log n."""
    count = [0]

    def merge(left: list[int], right: list[int]) -> list[int]:
        out: list[int] = []
        i = j = 0
        while i < len(left) and j < len(right):
            count[0] += 1
            if left[i] <= right[j]:
                out.append(left[i])
                i += 1
            else:
                out.append(right[j])
                j += 1
        out.extend(left[i:])
        out.extend(right[j:])
        return out

    def sort(a: list[int]) -> list[int]:
        if len(a) <= 1:
            return a
        mid = len(a) // 2
        return merge(sort(a[:mid]), sort(a[mid:]))

    return sort(list(items)), count[0]


def growth_report() -> list[tuple[str, int, int, float]]:
    """Run each routine at n and 2n and report the ratio of comparisons."""
    rows: list[tuple[str, int, int, float]] = []
    n = 512
    _, c1 = linear_search(list(range(n)), -1)
    _, c2 = linear_search(list(range(2 * n)), -1)
    rows.append(('linear search', c1, c2, c2 / c1))
    _, c1 = binary_search(list(range(n)), -1)
    _, c2 = binary_search(list(range(2 * n)), -1)
    rows.append(('binary search', c1, c2, c2 / c1))
    _, c1 = insertion_sort(list(range(n, 0, -1)))
    _, c2 = insertion_sort(list(range(2 * n, 0, -1)))
    rows.append(('insertion sort', c1, c2, c2 / c1))
    _, c1 = merge_sort(list(range(n, 0, -1)))
    _, c2 = merge_sort(list(range(2 * n, 0, -1)))
    rows.append(('merge sort', c1, c2, c2 / c1))
    return rows
