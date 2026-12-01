"""Lab 11: a tiny allocator with a lifetime model, and RAII that frees on every exit
path, in Python.

The arena hands out numbered blocks and reclaims them on free. It refuses the two
classic C bugs: a use of a freed block, and a free of a block that is already gone.
A ``Guard`` ties a block to a scope, so the free runs when the scope ends, whether it
ends by returning or by raising. The point is the shape: the same bookkeeping C asks
a programmer to do by hand, done by the language and checked by the tests.
"""

from __future__ import annotations


class LifetimeError(Exception):
    """Base for a lifetime bug in the model."""


class UseAfterFree(LifetimeError):
    """A handle was used after its block was freed. In C this is silent corruption."""


class DoubleFree(LifetimeError):
    """A block was freed twice, which corrupts the allocator's own bookkeeping."""


class NoSuchBlock(LifetimeError):
    """The arena had no free block, or the handle never named one."""


class Arena:
    """A fixed-size heap of blocks, with the bookkeeping C leaves to the programmer."""

    def __init__(self, capacity: int = 8) -> None:
        self._slots = [{'live': False, 'size': 0} for _ in range(capacity)]

    def alloc(self, size: int) -> int:
        """Take the first free block and return its handle."""
        for i, slot in enumerate(self._slots):
            if not slot['live']:
                slot['live'] = True
                slot['size'] = size
                return i
        raise NoSuchBlock('arena is full')

    def free(self, handle: int) -> None:
        """Release a block. Freeing a block that is already free is the bug Rust prevents."""
        if handle < 0 or handle >= len(self._slots):
            raise NoSuchBlock(handle)
        slot = self._slots[handle]
        if not slot['live']:
            raise DoubleFree(handle)
        slot['live'] = False

    def use_block(self, handle: int) -> int:
        """Touch a block, as reading or writing it would."""
        if handle < 0 or handle >= len(self._slots):
            raise NoSuchBlock(handle)
        slot = self._slots[handle]
        if not slot['live']:
            raise UseAfterFree(handle)
        return slot['size']

    def live(self) -> int:
        """How many blocks are still live. At program end, this is the leak count."""
        return sum(1 for slot in self._slots if slot['live'])


class Guard:
    """A block tied to a scope. Leaving the scope frees the block, on every path."""

    def __init__(self, arena: Arena, size: int) -> None:
        self.arena = arena
        self.handle = arena.alloc(size)

    def use_block(self) -> int:
        return self.arena.use_block(self.handle)

    def close(self) -> None:
        self.arena.free(self.handle)

    def __enter__(self) -> 'Guard':
        return self

    def __exit__(self, *exc) -> None:
        self.close()


def process(arena: Arena, fail: bool) -> int:
    """Allocate a block and maybe fail. The guard frees it on the error path too."""
    with Guard(arena, 16) as guard:
        size = guard.use_block()
        if fail:
            raise RuntimeError('boom')
        return size
