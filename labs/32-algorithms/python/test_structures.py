"""The behaviour the big-O argument promises: round-trips, a kept balance, and
a fixed visit order."""

import math

from structures import AVLTree, HashMap, bfs, dfs


def test_hash_map_round_trips_and_overwrites():
    m = HashMap()
    m.put('cat', 1)
    m.put('dog', 2)
    assert m.get('cat') == 1
    m.put('cat', 9)
    assert m.get('cat') == 9
    assert len(m) == 2


def test_hash_map_grows_and_survives_resize():
    m = HashMap(capacity=4)
    for i in range(100):
        m.put(i, i * i)
    assert len(m) == 100
    assert m.load_factor <= 0.75
    for i in range(100):
        assert m.get(i) == i * i


def test_hash_map_remove_then_missing_raises():
    m = HashMap()
    m.put('a', 1)
    m.remove('a')
    assert len(m) == 0
    raised = False
    try:
        m.get('a')
    except KeyError:
        raised = True
    assert raised


def test_avl_sorted_inserts_stay_sorted_and_short():
    t = AVLTree()
    n = 1000
    for i in range(n):
        t.insert(i, i)
    assert t.inorder() == list(range(n))
    # The AVL height is at most about 1.44 * log2(n + 2). A plain binary search
    # tree with sorted inserts would have height n, which this bound rules out.
    bound = math.ceil(1.44 * math.log2(n + 2) - 0.33) + 1
    assert t.height <= bound


def test_avl_get_and_balance_after_middle_inserts():
    t = AVLTree()
    for k in [5, 3, 8, 1, 4, 7, 9, 2, 6]:
        t.insert(k, str(k))
    assert t.get(6) == '6'
    assert t.inorder() == [1, 2, 3, 4, 5, 6, 7, 8, 9]
    assert t.height <= 4


GRAPH = {
    'A': ['B', 'C'],
    'B': ['D', 'E'],
    'C': ['F'],
    'D': [],
    'E': ['G'],
    'F': [],
    'G': [],
}


def test_bfs_visits_by_layer():
    assert bfs(GRAPH, 'A') == ['A', 'B', 'C', 'D', 'E', 'F', 'G']


def test_dfs_dives_and_backtracks():
    assert dfs(GRAPH, 'A') == ['A', 'B', 'D', 'E', 'G', 'C', 'F']
