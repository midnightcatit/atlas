//! Lab 08: storage and I/O, the cost of crossing from CPU to device.
//!
//! Three pieces, bottom up:
//! 1. a latency model that adds a per-stage cost, so a device crossing is seen
//!    to dominate the total;
//! 2. a disk-scheduling simulator (FCFS, SSTF, SCAN) that reports total head
//!    movement over a request queue;
//! 3. a DMA versus programmed-I/O comparison that counts CPU operations, so the
//!    per-byte cost of a copy is visible.
//!
//! The latency figures are illustrative, of the order you find in the usual
//! latency table and on common hardware. They are a model, not a datasheet.

/// Illustrative latencies in nanoseconds.
pub const L1_NS: u64 = 1;
pub const DRAM_NS: u64 = 100;
pub const SSD_NS: u64 = 100_000;
pub const DC_ROUND_TRIP_NS: u64 = 500_000;
pub const HDD_NS: u64 = 10_000_000;
pub const WAN_ROUND_TRIP_NS: u64 = 150_000_000;

/// One stage of an I/O path, with an illustrative cost in nanoseconds.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Stage {
	pub name: &'static str,
	pub ns: u64,
}

/// The read path: the software stages above the device, then the device itself.
/// The costs are illustrative of a read that misses the page cache, so the
/// device step is real and dominates.
pub fn read_path() -> Vec<Stage> {
	vec![
		Stage { name: "application", ns: 0 },
		Stage { name: "syscall", ns: 300 },
		Stage { name: "VFS", ns: 1_000 },
		Stage { name: "block layer", ns: 1_000 },
		Stage { name: "driver", ns: 1_000 },
		Stage { name: "device (SSD)", ns: SSD_NS },
	]
}

/// Sum the per-stage cost of a path.
pub fn total_ns(stages: &[Stage]) -> u64 {
	stages.iter().map(|s| s.ns).sum()
}

/// The share of the total spent in the named stage, in the range 0.0 to 1.0.
pub fn stage_share(stages: &[Stage], name: &str) -> f64 {
	let total = total_ns(stages);
	if total == 0 {
		return 0.0;
	}
	let part: u64 = stages.iter().filter(|s| s.name == name).map(|s| s.ns).sum();
	part as f64 / total as f64
}

/// Absolute distance between two cylinders.
pub fn movement(from: u32, to: u32) -> u64 {
	(from as i64 - to as i64).unsigned_abs()
}

/// First come, first served: serve the requests in arrival order.
pub fn fcfs(queue: &[u32], start: u32) -> u64 {
	let mut cur = start;
	let mut total = 0;
	for &r in queue {
		total += movement(cur, r);
		cur = r;
	}
	total
}

/// Shortest seek time first: always serve the nearest pending request. Greedy,
/// and it can starve a request far from the head.
pub fn sstf(queue: &[u32], start: u32) -> u64 {
	let mut pending = queue.to_vec();
	let mut cur = start;
	let mut total = 0;
	while !pending.is_empty() {
		let mut best = 0;
		for i in 1..pending.len() {
			if movement(cur, pending[i]) < movement(cur, pending[best]) {
				best = i;
			}
		}
		let r = pending.remove(best);
		total += movement(cur, r);
		cur = r;
	}
	total
}

/// SCAN, the elevator. Sweep in the chosen direction serving requests, reach the
/// end of the disk, then reverse and serve the rest. `max_cyl` is the highest
/// cylinder, and `dir_up` is the initial direction.
pub fn scan(queue: &[u32], start: u32, max_cyl: u32, dir_up: bool) -> u64 {
	let mut up: Vec<u32> = queue.iter().copied().filter(|&r| r >= start).collect();
	let mut down: Vec<u32> = queue.iter().copied().filter(|&r| r < start).collect();
	up.sort_unstable();
	down.sort_unstable_by(|a, b| b.cmp(a));
	let mut cur = start;
	let mut total = 0;
	if dir_up {
		for &r in &up {
			total += movement(cur, r);
			cur = r;
		}
		total += movement(cur, max_cyl);
		cur = max_cyl;
		for &r in &down {
			total += movement(cur, r);
			cur = r;
		}
	} else {
		for &r in &down {
			total += movement(cur, r);
			cur = r;
		}
		total += movement(cur, 0);
		cur = 0;
		for &r in &up {
			total += movement(cur, r);
			cur = r;
		}
	}
	total
}

/// Programmed I/O: the CPU copies each word by hand, a read and a write per
/// word. The cost grows with the transfer size.
pub fn programmed_io_cpu_ops(bytes: u64, word: u64) -> u64 {
	let words = (bytes + word - 1) / word;
	words * 2
}

/// DMA: the CPU programs one small descriptor, then the engine moves the bytes.
/// The CPU cost is fixed, whatever the transfer size.
pub const DMA_SETUP_OPS: u64 = 8;

/// Whether DMA does less CPU work than programmed I/O for this transfer. True
/// once the transfer is larger than a few words, where the setup pays for
/// itself.
pub fn dma_is_cheaper(bytes: u64, word: u64) -> bool {
	DMA_SETUP_OPS < programmed_io_cpu_ops(bytes, word)
}
