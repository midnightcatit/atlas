"""Lab 07: virtual memory, a page table, a TLB, and the walk between them.

A virtual address is split into a page number and an offset. The page number is
translated through a two-level page table; the offset passes through. The TLB
caches recent translations so most accesses skip the walk. The MMU here counts
hits, walks, and faults, which is the whole story of the module in three numbers.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class Entry:
    """A page table entry: whether the page is present, and its frame if so."""

    present: bool = False
    frame: int = 0


class PageTable:
    """A two-level page table.

    The virtual page number is split into an L1 index and an L2 index, so a walk
    reads two levels. Only the second-level tables that are used are allocated,
    which is the point of a tree over one flat table.
    """

    def __init__(self, offset_bits: int, index_bits: int) -> None:
        self.offset_bits = offset_bits
        self.index_bits = index_bits
        self._l2_len = 1 << index_bits
        self._l1 = [False] * (1 << index_bits)
        self._l2 = [Entry() for _ in range((1 << index_bits) * self._l2_len)]

    @property
    def page_size(self) -> int:
        return 1 << self.offset_bits

    def _in_range(self, vpn: int) -> bool:
        # The table covers 2 * index_bits bits of page number.
        return vpn < (1 << (2 * self.index_bits))

    def _split(self, vpn: int) -> tuple[int, int]:
        mask = (1 << self.index_bits) - 1
        return (vpn >> self.index_bits) & mask, vpn & mask

    def map(self, vpn: int, frame: int) -> None:
        """Map a virtual page number to a frame, allocating its L2 table."""
        l1, l2 = self._split(vpn)
        self._l1[l1] = True
        self._l2[l1 * self._l2_len + l2] = Entry(present=True, frame=frame)

    def walk(self, vpn: int) -> int | None:
        """Walk the two levels. Returns the frame when both levels are present."""
        if not self._in_range(vpn):
            return None
        l1, l2 = self._split(vpn)
        if not self._l1[l1]:
            return None
        entry = self._l2[l1 * self._l2_len + l2]
        return entry.frame if entry.present else None


class Tlb:
    """A small, fully associative TLB with least-recently-used replacement.

    The list holds ``(page number, frame)`` pairs, most recently used first.
    """

    def __init__(self, entries: int) -> None:
        self.entries = entries
        self._order: list[tuple[int, int]] = []

    def lookup(self, vpn: int) -> int | None:
        """The frame for a page number, if the TLB holds it."""
        for v, f in self._order:
            if v == vpn:
                return f
        return None

    def touch(self, vpn: int, frame: int) -> None:
        """Record a hit or a fill, evicting the least recently used entry."""
        self._order = [(v, f) for v, f in self._order if v != vpn]
        self._order.insert(0, (vpn, frame))
        del self._order[self.entries:]

    def order(self) -> list[tuple[int, int]]:
        return list(self._order)

    def __len__(self) -> int:
        return len(self._order)


@dataclass
class Stats:
    """Running counts for a stream of accesses."""

    hits: int = 0
    walks: int = 0
    faults: int = 0

    @property
    def misses(self) -> int:
        """Every TLB miss leads to a walk or a fault."""
        return self.walks + self.faults

    @property
    def accesses(self) -> int:
        return self.hits + self.misses


class Mmu:
    """The translation path: a TLB in front of a page table."""

    def __init__(self, offset_bits: int, index_bits: int, tlb_entries: int) -> None:
        self.tlb = Tlb(tlb_entries)
        self.table = PageTable(offset_bits, index_bits)
        self.stats = Stats()

    @property
    def page_size(self) -> int:
        return self.table.page_size

    def access(self, vaddr: int) -> tuple[str, int | None]:
        """Translate one virtual address and record what happened."""
        vpn = vaddr >> self.table.offset_bits
        frame = self.tlb.lookup(vpn)
        if frame is not None:
            self.tlb.touch(vpn, frame)
            self.stats.hits += 1
            return ("hit", frame)
        frame = self.table.walk(vpn)
        if frame is not None:
            self.tlb.touch(vpn, frame)
            self.stats.walks += 1
            return ("walk", frame)
        self.stats.faults += 1
        return ("fault", None)


def tlb_reach(entries: int, page_size: int) -> int:
    """How much memory a TLB covers: entries times page size, in bytes."""
    return entries * page_size


def physical_address(vaddr: int, frame: int, offset_bits: int) -> int:
    """Reassemble a physical address: the frame, then the original offset."""
    offset = vaddr & ((1 << offset_bits) - 1)
    return (frame << offset_bits) | offset
