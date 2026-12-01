"""Lab 10: a memory-ordering model and a lock-free counter, in Python.

The store buffer is a small deterministic model of the picture in the module: a
writer fills its own buffer and then publishes a flag, and a reader can see the flag
before the payload unless a release drains the buffer first. The counters are real:
several threads hammer one, and the tests assert the total is exact, which a lost
update would break.

Python's GIL makes a plain ``+= 1`` look atomic, but it is not, and it is not the
point. The counter here is built the way a lock-free counter is built in a language
without the GIL, with an explicit compare-and-swap loop, so the shape is the same.
"""

from __future__ import annotations

import threading


class StoreBuffer:
    """A writer's store buffer, small enough to reason about.

    ``produce`` stages a payload write and then a flag write. ``reader_sees`` returns
    what another thread could observe: the flag, always, and the payload only if the
    buffer was drained first. Drain happens on a release store (writer side) or an
    acquire load (reader side), the pairing the memory model defines.
    """

    def __init__(self) -> None:
        self.payload = 0
        self.flag = 0
        self._drained = False

    def produce(self) -> None:
        """Stage the two writes, as ``x = 1; flag = 1;`` would."""
        self.payload = 1
        self.flag = 1
        self._drained = False

    def release(self) -> None:
        """A release store: the writer drains its buffer before publishing."""
        self._drained = True

    def acquire(self) -> None:
        """An acquire load: observing the flag also pulls in the payload."""
        self._drained = True

    def reader_sees(self) -> tuple[int, int]:
        """What a second thread can see: the flag, and the payload only if drained."""
        return (self.payload if self._drained else 0, self.flag)


class CasCounter:
    """A counter whose increment is a compare-and-swap loop.

    The compare-and-swap is guarded by a small lock here only because Python has no
    hardware CAS to call; the loop around it is the real pattern, retry until the
    swap succeeds.
    """

    def __init__(self) -> None:
        self._value = 0
        self._cas_lock = threading.Lock()

    def compare_and_swap(self, expected: int, new: int) -> bool:
        with self._cas_lock:
            if self._value == expected:
                self._value = new
                return True
            return False

    def increment(self) -> None:
        while True:
            current = self._value
            if self.compare_and_swap(current, current + 1):
                return

    def get(self) -> int:
        return self._value


class ShardedCounter:
    """A counter sharded one slot per thread, summed only on read."""

    def __init__(self, shards: int) -> None:
        assert shards >= 1, 'need at least one shard'
        self._slots = [0] * shards
        self._locks = [threading.Lock() for _ in range(shards)]

    def add(self, shard: int, value: int) -> None:
        i = shard % len(self._slots)
        with self._locks[i]:
            self._slots[i] += value

    def sum(self) -> int:
        return sum(self._slots)


def hammer(counter, threads: int, per_thread: int) -> None:
    """Increment a shared counter from ``threads`` threads."""
    workers = [threading.Thread(target=_run_increments, args=(counter, per_thread)) for _ in range(threads)]
    for w in workers:
        w.start()
    for w in workers:
        w.join()


def _run_increments(counter, per_thread: int) -> None:
    for _ in range(per_thread):
        counter.increment()


def hammer_sharded(counter: ShardedCounter, threads: int, per_thread: int) -> None:
    """Each thread owns one shard, so no two threads touch the same counter."""
    workers = [
        threading.Thread(target=counter.add, args=(shard, per_thread)) for shard in range(threads)
    ]
    for w in workers:
        w.start()
    for w in workers:
        w.join()
