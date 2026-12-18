"""Lab 13: a single-producer single-consumer packet ring and a copy-count model, in
Python.

The ring is the shared structure at the heart of every bypass path: a producer
writes a slot and then publishes its index, a consumer reads the slot and then
publishes its own. The copy model turns the receive paths into a number of software
copies per byte, so the chart in the module is the same arithmetic as the code.
"""

from __future__ import annotations

from enum import Enum


class Ring:
    """A fixed-capacity ring of packet slots, with a producer and a consumer index."""

    def __init__(self, capacity: int) -> None:
        assert capacity > 0 and (capacity & (capacity - 1)) == 0, 'capacity must be a power of two'
        self._slots = [0] * capacity
        self._mask = capacity - 1
        self._produced = 0
        self._consumed = 0

    def capacity(self) -> int:
        return len(self._slots)

    def __len__(self) -> int:
        return self._produced - self._consumed

    def is_empty(self) -> bool:
        return self._produced == self._consumed

    def is_full(self) -> bool:
        return len(self) == len(self._slots)

    def push(self, packet: int) -> bool:
        """Enqueue one packet, or return False when the ring is full."""
        if self.is_full():
            return False
        self._slots[self._produced & self._mask] = packet
        # Publish only after the slot is written.
        self._produced += 1
        return True

    def pop(self) -> int | None:
        """Dequeue one packet, or None when the ring is empty."""
        if self.is_empty():
            return None
        packet = self._slots[self._consumed & self._mask]
        # Publish only after the slot is read.
        self._consumed += 1
        return packet

    def drain(self, batch: int) -> list[int]:
        """Drain up to ``batch`` packets in one pass, the poll-mode consumer's loop."""
        out: list[int] = []
        for _ in range(batch):
            packet = self.pop()
            if packet is None:
                break
            out.append(packet)
        return out


def produce_n(ring: Ring, packets: int) -> tuple[int, int]:
    """Push ``packets`` (0..n) into the ring and report how many were dropped."""
    pushed = dropped = 0
    for p in range(packets):
        if ring.push(p):
            pushed += 1
        else:
            dropped += 1
    return pushed, dropped


class Path(Enum):
    """A receive path, from the full kernel stack to full bypass."""

    SOCKET = 'socket'
    IO_URING = 'io_uring'
    AF_XDP = 'af_xdp'
    DPDK = 'dpdk'
    RDMA = 'rdma'

    def copies(self) -> int:
        """Software copies of each received byte on this path."""
        return {
            Path.SOCKET: 2,   # into the socket buffer, then into the app
            Path.IO_URING: 1, # one copy, batched submission
            Path.AF_XDP: 1,   # zero-copy mode brings this to 0
            Path.DPDK: 0,     # the app reads the ring directly
            Path.RDMA: 0,     # the card writes into app memory
        }[self]

    def syscalls_per_message(self) -> int:
        """Kernel crossings per message on this path."""
        return 1 if self is Path.SOCKET else 0
