"""Lab 18: a fixed-block memory pool and a first-touch model.

The pool pre-allocates one arena and carves it into equal blocks at construction,
threading the unused blocks onto a free list. Allocating pops a block and freeing
pushes one back, so the hot path never calls the general allocator and never
grows, which is what keeps it off the page fault. The first-touch model records
where a page lands and counts the accesses that cross to another node.
"""

from __future__ import annotations


class MemoryPool:
    """A pool of fixed-size blocks carved from one arena."""

    def __init__(self, block_size: int, block_count: int) -> None:
        if block_size <= 0:
            raise ValueError("block size must be positive")
        if block_count <= 0:
            raise ValueError("block count must be positive")
        self._block_size = block_size
        self._block_count = block_count
        # The free list starts as every block, stacked so the first alloc is block 0.
        self._free: list[int] = list(range(block_count - 1, -1, -1))
        self._in_use: set[int] = set()
        self._allocations = 0

    @property
    def block_size(self) -> int:
        return self._block_size

    @property
    def block_count(self) -> int:
        return self._block_count

    def block_address(self, block: int) -> int:
        """The byte address of a block: its index times the block size."""
        return block * self._block_size

    def available(self) -> int:
        return len(self._free)

    def in_use(self) -> int:
        return len(self._in_use)

    def allocations(self) -> int:
        """How many allocations this pool has served over its life."""
        return self._allocations

    def alloc(self) -> int | None:
        """Take a block, or None when the pool is exhausted.

        The pool never grows and never faults; exhaustion is a normal return.
        """
        if not self._free:
            return None
        block = self._free.pop()
        self._in_use.add(block)
        self._allocations += 1
        return block

    def free(self, block: int) -> None:
        """Return a block to the pool. Raises if it was not checked out."""
        if block < 0 or block >= self._block_count:
            raise ValueError("block index out of range")
        if block not in self._in_use:
            raise ValueError(f"block {block} is not checked out")
        self._in_use.discard(block)
        self._free.append(block)


def first_touch(touches: list[tuple[int, int]]) -> dict[int, int]:
    """The node that owns each page: the node of the first write."""
    home: dict[int, int] = {}
    for page, node in touches:
        home.setdefault(page, node)
    return home


def remote_accesses(touches: list[tuple[int, int]], home: dict[int, int]) -> int:
    """How many accesses land on a node other than the page's owner."""
    return sum(1 for page, node in touches if home.get(page) not in (None, node))
