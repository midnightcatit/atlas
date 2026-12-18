"""Lab 32: a hash map, a balanced tree, and a graph search, written out.

The hash map uses separate chaining and grows when the load factor is too high.
The tree is an AVL tree, so it rebalances with rotations and keeps its height
logarithmic even for sorted inserts. The graph search runs breadth-first with a
queue and depth-first with a stack over one adjacency list.
"""

from __future__ import annotations

from collections import deque

_FNV_OFFSET = 0xCBF29CE484222325
_FNV_PRIME = 0x100000001B3
_MASK = 0xFFFFFFFFFFFFFFFF


def fnv1a(key: object) -> int:
    """A small, deterministic hash, so bucket placement is reproducible."""
    h = _FNV_OFFSET
    for byte in str(key).encode('utf-8'):
        h ^= byte
        h = (h * _FNV_PRIME) & _MASK
    return h


class HashMap:
    """A hash table with separate chaining and a load-factor bound."""

    def __init__(self, capacity: int = 8) -> None:
        self._buckets: list[list[tuple[object, object]]] = [[] for _ in range(capacity)]
        self._size = 0

    def __len__(self) -> int:
        return self._size

    @property
    def load_factor(self) -> float:
        return self._size / len(self._buckets)

    def _index(self, key: object) -> int:
        return fnv1a(key) % len(self._buckets)

    def put(self, key: object, value: object) -> None:
        bucket = self._buckets[self._index(key)]
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, value)
                return
        bucket.append((key, value))
        self._size += 1
        if self.load_factor > 0.75:
            self._resize(len(self._buckets) * 2)

    def get(self, key: object) -> object:
        for k, v in self._buckets[self._index(key)]:
            if k == key:
                return v
        raise KeyError(key)

    def remove(self, key: object) -> None:
        bucket = self._buckets[self._index(key)]
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket.pop(i)
                self._size -= 1
                return
        raise KeyError(key)

    def _resize(self, capacity: int) -> None:
        old = self._buckets
        self._buckets = [[] for _ in range(capacity)]
        self._size = 0
        for bucket in old:
            for k, v in bucket:
                self.put(k, v)


class AVLNode:
    __slots__ = ('key', 'value', 'left', 'right', 'height')

    def __init__(self, key: object, value: object) -> None:
        self.key = key
        self.value = value
        self.left: AVLNode | None = None
        self.right: AVLNode | None = None
        self.height = 1


def _height(node: AVLNode | None) -> int:
    return node.height if node else 0


class AVLTree:
    """A self-balancing binary search tree, kept balanced by rotations."""

    def __init__(self) -> None:
        self.root: AVLNode | None = None
        self._size = 0

    def __len__(self) -> int:
        return self._size

    @property
    def height(self) -> int:
        return _height(self.root)

    def insert(self, key: object, value: object) -> None:
        self.root = self._insert(self.root, key, value)

    def _insert(self, node: AVLNode | None, key: object, value: object) -> AVLNode:
        if node is None:
            self._size += 1
            return AVLNode(key, value)
        if key < node.key:
            node.left = self._insert(node.left, key, value)
        elif key > node.key:
            node.right = self._insert(node.right, key, value)
        else:
            node.value = value
            return node
        return self._rebalance(node)

    def get(self, key: object) -> object:
        node = self.root
        while node is not None:
            if key == node.key:
                return node.value
            node = node.left if key < node.key else node.right
        raise KeyError(key)

    def inorder(self) -> list[object]:
        out: list[object] = []
        self._inorder(self.root, out)
        return out

    def _inorder(self, node: AVLNode | None, out: list[object]) -> None:
        if node is None:
            return
        self._inorder(node.left, out)
        out.append(node.key)
        self._inorder(node.right, out)

    def _rebalance(self, node: AVLNode) -> AVLNode:
        node.height = 1 + max(_height(node.left), _height(node.right))
        balance = _height(node.left) - _height(node.right)
        if balance > 1:
            if _height(node.left.left) < _height(node.left.right):  # type: ignore[union-attr]
                node.left = self._rotate_left(node.left)  # type: ignore[arg-type]
            return self._rotate_right(node)
        if balance < -1:
            if _height(node.right.right) < _height(node.right.left):  # type: ignore[union-attr]
                node.right = self._rotate_right(node.right)  # type: ignore[arg-type]
            return self._rotate_left(node)
        return node

    @staticmethod
    def _rotate_right(y: AVLNode) -> AVLNode:
        x = y.left
        assert x is not None
        y.left = x.right
        x.right = y
        y.height = 1 + max(_height(y.left), _height(y.right))
        x.height = 1 + max(_height(x.left), _height(x.right))
        return x

    @staticmethod
    def _rotate_left(x: AVLNode) -> AVLNode:
        y = x.right
        assert y is not None
        x.right = y.left
        y.left = x
        x.height = 1 + max(_height(x.left), _height(x.right))
        y.height = 1 + max(_height(y.left), _height(y.right))
        return y


def bfs(adj: dict[str, list[str]], start: str) -> list[str]:
    """Breadth-first visit order from start, over an adjacency list."""
    seen = {start}
    order: list[str] = []
    q: deque[str] = deque([start])
    while q:
        v = q.popleft()
        order.append(v)
        for w in adj.get(v, []):
            if w not in seen:
                seen.add(w)
                q.append(w)
    return order


def dfs(adj: dict[str, list[str]], start: str) -> list[str]:
    """Depth-first visit order from start, over an adjacency list."""
    seen: set[str] = set()
    order: list[str] = []
    stack = [start]
    while stack:
        v = stack.pop()
        if v in seen:
            continue
        seen.add(v)
        order.append(v)
        for w in reversed(adj.get(v, [])):
            if w not in seen:
                stack.append(w)
    return order
