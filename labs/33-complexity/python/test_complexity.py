"""The measured ratios match the predicted classes."""

from complexity import binary_search, insertion_sort, linear_search, merge_sort


def test_linear_search_is_linear():
    _, c1 = linear_search(list(range(2000)), -1)
    _, c2 = linear_search(list(range(4000)), -1)
    assert 1.8 <= c2 / c1 <= 2.2


def test_binary_search_is_logarithmic():
    _, c1 = binary_search(list(range(1024)), -1)
    _, c2 = binary_search(list(range(2048)), -1)
    # One extra halving per doubling means the count rises by about one.
    assert 1 <= c2 - c1 <= 2


def test_insertion_sort_is_quadratic():
    _, c1 = insertion_sort(list(range(400, 0, -1)))
    _, c2 = insertion_sort(list(range(800, 0, -1)))
    assert 3.5 <= c2 / c1 <= 4.5


def test_merge_sort_is_nlogn():
    a, c1 = merge_sort(list(range(1024, 0, -1)))
    b, c2 = merge_sort(list(range(2048, 0, -1)))
    assert a == list(range(1, 1025))
    assert b == list(range(1, 2049))
    assert 2.0 <= c2 / c1 <= 2.6
