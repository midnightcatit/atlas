"""Lab 17: a single-producer single-consumer ring buffer.

A fixed array of power-of-two slots and two free-running cursors. The producer
writes a value into ``write & mask`` and then advances ``write``; the consumer
reads ``write``, takes the value at ``read & mask``, and advances ``read``. Each
cursor is written by one side only, so nothing is shared for writing and no lock
is needed. The Rust twin of this lab carries the atomics and the two-thread test;
here the focus is the index arithmetic and the wrap.
"""

from __future__ import annotations


class RingBuffer:
    """A bounded ring buffer with explicit backpressure when full or empty."""

    def __init__(self, capacity: int) -> None:
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        if capacity & (capacity - 1):
            raise ValueError("capacity must be a power of two")
        self._mask = capacity - 1
        self._buf: list[int | None] = [None] * capacity
        # Free-running cursors: they count messages ever and never wrap.
        self._write = 0
        self._read = 0

    def capacity(self) -> int:
        return self._mask + 1

    def __len__(self) -> int:
        return self._write - self._read

    def is_empty(self) -> bool:
        return self._write == self._read

    def is_full(self) -> bool:
        return self._write - self._read == self.capacity()

    def push(self, value: int) -> bool:
        """Push a value. Returns False and changes nothing when full."""
        if self.is_full():
            return False
        self._buf[self._write & self._mask] = value
        self._write += 1
        return True

    def pop(self) -> int | None:
        """Pop the oldest value, or None when empty."""
        if self.is_empty():
            return None
        value = self._buf[self._read & self._mask]
        self._buf[self._read & self._mask] = None
        self._read += 1
        return value
