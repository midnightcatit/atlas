"""Pin a known address stream to exact hit, walk, and fault counts, and show the
effect of a larger page size on TLB coverage."""

from vm import Mmu, Tlb, physical_address, tlb_reach


def build(offset_bits: int, index_bits: int, tlb_entries: int, pages: list[int]) -> Mmu:
    m = Mmu(offset_bits, index_bits, tlb_entries)
    for i, vpn in enumerate(pages):
        m.table.map(vpn, 100 + i)
    return m


def test_known_stream_pins_hit_and_walk_counts():
    # Eight pages mapped, four TLB entries. The stream revisits page 1 three
    # times, then walks six distinct pages, then returns to page 1 after it has
    # been evicted. Two hits, nine walks, no faults.
    m = build(12, 4, 4, list(range(8)))
    stream = [
        0x1000, 0x1004, 0x1008, 0x2000, 0x3000, 0x4000, 0x5000, 0x1000, 0x6000, 0x7000, 0x0000,
    ]
    for a in stream:
        m.access(a)
    assert m.stats.hits == 2
    assert m.stats.walks == 9
    assert m.stats.faults == 0
    assert m.stats.misses == 9
    assert m.stats.accesses == 11


def test_an_unmapped_page_faults():
    m = build(12, 4, 4, list(range(8)))
    assert m.access(0x1000) == ("walk", 101)
    assert m.access(0x9000) == ("fault", None)
    assert m.stats.hits == 0
    assert m.stats.walks == 1
    assert m.stats.faults == 1


def test_a_larger_page_size_covers_more():
    stream = [0x0, 0x1000, 0x2000, 0x3000, 0x4000, 0x5000, 0x6000, 0x7000]

    # 4 KiB pages: eight distinct pages, so eight walks and no reuse.
    small = build(12, 4, 4, list(range(8)))
    for a in stream:
        small.access(a)
    assert small.stats.walks == 8
    assert small.stats.hits == 0

    # 2 MiB pages: all eight addresses fall in page 0, so one walk and seven hits.
    big = build(21, 4, 4, [0])
    for a in stream:
        big.access(a)
    assert big.stats.walks == 1
    assert big.stats.hits == 7


def test_tlb_reach_is_entries_times_page_size():
    assert tlb_reach(64, 4096) == 262_144
    assert tlb_reach(64, 2 * 1024 * 1024) == 134_217_728
    assert tlb_reach(1536, 4096) == 6_291_456


def test_physical_address_keeps_the_offset():
    # vaddr 0x1abc is page 1, offset 0xabc. Frame 101 gives 0x65abc.
    pa = physical_address(0x1abc, 101, 12)
    assert pa == (101 << 12) | 0xabc
    assert pa & 0xFFF == 0xABC


def test_tlb_evicts_the_least_recently_used():
    t = Tlb(2)
    t.touch(1, 101)
    t.touch(2, 102)
    t.touch(1, 101)  # page 1 is now most recent
    t.touch(3, 103)  # so page 2 is evicted
    assert t.lookup(1) == 101
    assert t.lookup(2) is None
    assert t.lookup(3) == 103
    assert len(t) == 2
