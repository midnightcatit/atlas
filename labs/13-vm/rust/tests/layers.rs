//! Pin a known address stream to exact hit, walk, and fault counts, and show the
//! effect of a larger page size on TLB coverage.

use vm::*;

fn build(offset_bits: u32, index_bits: u32, tlb_entries: usize, pages: &[u64]) -> Mmu {
	let mut m = Mmu::new(offset_bits, index_bits, tlb_entries);
	for (i, &vpn) in pages.iter().enumerate() {
		m.table.map(vpn, 100 + i as u64);
	}
	m
}

#[test]
fn known_stream_pins_hit_and_walk_counts() {
	// Eight pages mapped, four TLB entries. The stream revisits page 1 three
	// times, then walks six distinct pages, then returns to page 1 after it has
	// been evicted. Two hits, nine walks, no faults.
	let pages: Vec<u64> = (0..8).collect();
	let mut m = build(12, 4, 4, &pages);
	let stream = [
		0x1000u64, 0x1004, 0x1008, 0x2000, 0x3000, 0x4000, 0x5000, 0x1000, 0x6000, 0x7000, 0x0000,
	];
	for a in stream {
		m.access(a);
	}
	assert_eq!(m.stats.hits, 2);
	assert_eq!(m.stats.walks, 9);
	assert_eq!(m.stats.faults, 0);
	assert_eq!(m.stats.misses(), 9);
	assert_eq!(m.stats.accesses(), 11);
}

#[test]
fn an_unmapped_page_faults() {
	let pages: Vec<u64> = (0..8).collect();
	let mut m = build(12, 4, 4, &pages);
	assert_eq!(m.access(0x1000), Outcome::Walk(101));
	assert_eq!(m.access(0x9000), Outcome::Fault);
	assert_eq!(m.stats.hits, 0);
	assert_eq!(m.stats.walks, 1);
	assert_eq!(m.stats.faults, 1);
}

#[test]
fn a_larger_page_size_covers_more() {
	let stream = [0x0u64, 0x1000, 0x2000, 0x3000, 0x4000, 0x5000, 0x6000, 0x7000];

	// 4 KiB pages: eight distinct pages, so eight walks and no reuse.
	let mut small = build(12, 4, 4, &(0..8).collect::<Vec<_>>());
	for a in stream {
		small.access(a);
	}
	assert_eq!(small.stats.walks, 8);
	assert_eq!(small.stats.hits, 0);

	// 2 MiB pages: all eight addresses fall in page 0, so one walk and seven hits.
	let mut big = build(21, 4, 4, &[0]);
	for a in stream {
		big.access(a);
	}
	assert_eq!(big.stats.walks, 1);
	assert_eq!(big.stats.hits, 7);
}

#[test]
fn tlb_reach_is_entries_times_page_size() {
	assert_eq!(tlb_reach(64, 4096), 262_144);
	assert_eq!(tlb_reach(64, 2 * 1024 * 1024), 134_217_728);
	assert_eq!(tlb_reach(1536, 4096), 6_291_456);
}

#[test]
fn physical_address_keeps_the_offset() {
	// vaddr 0x1abc is page 1, offset 0xabc. Frame 101 gives 0x65abc.
	let pa = physical_address(0x1abc, 101, 12);
	assert_eq!(pa, (101 << 12) | 0xabc);
	assert_eq!(pa & 0xfff, 0xabc);
}

#[test]
fn tlb_evicts_the_least_recently_used() {
	let mut t = Tlb::new(2);
	t.touch(1, 101);
	t.touch(2, 102);
	t.touch(1, 101); // page 1 is now most recent
	t.touch(3, 103); // so page 2 is evicted
	assert_eq!(t.lookup(1), Some(101));
	assert_eq!(t.lookup(2), None);
	assert_eq!(t.lookup(3), Some(103));
	assert_eq!(t.len(), 2);
}
