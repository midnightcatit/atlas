//! Lab 07: virtual memory, a page table, a TLB, and the walk between them.
//!
//! A virtual address is split into a page number and an offset. The page number
//! is translated through a two-level page table; the offset passes through. The
//! TLB caches recent translations so most accesses skip the walk. The MMU here
//! counts hits, walks, and faults, which is the whole story of the module in
//! three numbers.

/// A page table entry: whether the page is present, and its frame if so.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Entry {
	pub present: bool,
	pub frame: u64,
}

/// A two-level page table. The virtual page number is split into an L1 index and
/// an L2 index, so a walk reads two levels. Only the second-level tables that are
/// used are allocated, which is the point of a tree over one flat table.
pub struct PageTable {
	offset_bits: u32,
	index_bits: u32,
	l1: Vec<bool>,
	l2: Vec<Entry>,
	l2_len: usize,
}

impl PageTable {
	pub fn new(offset_bits: u32, index_bits: u32) -> Self {
		let l1_len = 1usize << index_bits;
		let l2_len = 1usize << index_bits;
		Self {
			offset_bits,
			index_bits,
			l1: vec![false; l1_len],
			l2: vec![Entry::default(); l1_len * l2_len],
			l2_len,
		}
	}

	pub fn page_size(&self) -> u64 {
		1u64 << self.offset_bits
	}

	/// The table covers `2 * index_bits` bits of page number.
	fn in_range(&self, vpn: u64) -> bool {
		vpn < (1u64 << (2 * self.index_bits))
	}

	fn split(&self, vpn: u64) -> (usize, usize) {
		let mask = (1u64 << self.index_bits) - 1;
		let l2 = (vpn & mask) as usize;
		let l1 = ((vpn >> self.index_bits) & mask) as usize;
		(l1, l2)
	}

	/// Map a virtual page number to a frame, allocating its second-level table.
	pub fn map(&mut self, vpn: u64, frame: u64) {
		let (l1, l2) = self.split(vpn);
		self.l1[l1] = true;
		self.l2[l1 * self.l2_len + l2] = Entry { present: true, frame };
	}

	/// Walk the two levels. Returns the frame when both levels are present.
	pub fn walk(&self, vpn: u64) -> Option<u64> {
		if !self.in_range(vpn) {
			return None;
		}
		let (l1, l2) = self.split(vpn);
		if !self.l1[l1] {
			return None;
		}
		let entry = self.l2[l1 * self.l2_len + l2];
		if entry.present {
			Some(entry.frame)
		} else {
			None
		}
	}
}

/// A small, fully associative TLB with least-recently-used replacement. The
/// vector holds `(page number, frame)` pairs, most recently used first.
pub struct Tlb {
	entries: usize,
	order: Vec<(u64, u64)>,
}

impl Tlb {
	pub fn new(entries: usize) -> Self {
		Self { entries, order: Vec::new() }
	}

	pub fn entries(&self) -> usize {
		self.entries
	}

	pub fn len(&self) -> usize {
		self.order.len()
	}

	pub fn is_empty(&self) -> bool {
		self.order.is_empty()
	}

	/// The frame for a page number, if the TLB holds it.
	pub fn lookup(&self, vpn: u64) -> Option<u64> {
		self.order.iter().find(|(v, _)| *v == vpn).map(|(_, f)| *f)
	}

	/// Record a hit or a fill: move the page number to the front, evicting the
	/// least recently used entry when the TLB is full.
	pub fn touch(&mut self, vpn: u64, frame: u64) {
		self.order.retain(|(v, _)| *v != vpn);
		self.order.insert(0, (vpn, frame));
		self.order.truncate(self.entries);
	}

	/// The `(page number, frame)` pairs, most recently used first.
	pub fn order(&self) -> &[(u64, u64)] {
		&self.order
	}
}

/// What one access did.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Outcome {
	/// The TLB held the translation.
	Hit(u64),
	/// The TLB missed and the walk found a present entry.
	Walk(u64),
	/// The TLB missed and the walk found no present entry.
	Fault,
}

/// Running counts for a stream of accesses.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Stats {
	pub hits: u64,
	pub walks: u64,
	pub faults: u64,
}

impl Stats {
	/// Every TLB miss leads to a walk or a fault.
	pub fn misses(&self) -> u64 {
		self.walks + self.faults
	}

	pub fn accesses(&self) -> u64 {
		self.hits + self.misses()
	}
}

/// The translation path: a TLB in front of a page table.
pub struct Mmu {
	pub tlb: Tlb,
	pub table: PageTable,
	pub stats: Stats,
}

impl Mmu {
	pub fn new(offset_bits: u32, index_bits: u32, tlb_entries: usize) -> Self {
		Self {
			tlb: Tlb::new(tlb_entries),
			table: PageTable::new(offset_bits, index_bits),
			stats: Stats::default(),
		}
	}

	pub fn page_size(&self) -> u64 {
		self.table.page_size()
	}

	/// Translate one virtual address and record what happened.
	pub fn access(&mut self, vaddr: u64) -> Outcome {
		let vpn = vaddr >> self.table.offset_bits;
		if let Some(frame) = self.tlb.lookup(vpn) {
			self.tlb.touch(vpn, frame);
			self.stats.hits += 1;
			return Outcome::Hit(frame);
		}
		match self.table.walk(vpn) {
			Some(frame) => {
				self.tlb.touch(vpn, frame);
				self.stats.walks += 1;
				Outcome::Walk(frame)
			}
			None => {
				self.stats.faults += 1;
				Outcome::Fault
			}
		}
	}
}

/// How much memory a TLB covers: entries times page size, in bytes.
pub fn tlb_reach(entries: u64, page_size: u64) -> u64 {
	entries * page_size
}

/// Reassemble a physical address: the frame, then the original offset.
pub fn physical_address(vaddr: u64, frame: u64, offset_bits: u32) -> u64 {
	let offset = vaddr & ((1u64 << offset_bits) - 1);
	(frame << offset_bits) | offset
}
