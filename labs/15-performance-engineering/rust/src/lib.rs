//! Lab 15: a cache-effect and false-sharing benchmark harness.
//!
//! Two things the module claims are made into code here. The stride model counts
//! the distinct cache lines a strided walk touches and divides by the number of
//! accesses, so the cliff at the line size is a number a test can pin. The
//! cache-line padding is real: a counter wrapped in `#[repr(align(64))]` is a full
//! line wide, so two of them never share one, and the timer helper reports a median
//! and a high percentile instead of a single run.

use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::thread;

/// The cache line a modern core moves and tracks.
pub const CACHE_LINE: usize = 64;
/// The element size assumed by the stride model, one `u64`.
pub const ELEMENT_BYTES: usize = 8;

/// A value padded to a full cache line, so two of them never share one.
#[repr(align(64))]
pub struct PaddedAtomic(pub AtomicU64);

impl PaddedAtomic {
	pub fn new(value: u64) -> Self {
		Self(AtomicU64::new(value))
	}

	pub fn get(&self) -> u64 {
		self.0.load(Ordering::Relaxed)
	}
}

/// The distinct cache lines a walk touches, stepping by `stride` through `length`
/// elements, with `line_elems` elements per line.
pub fn lines_touched(stride: usize, length: usize, line_elems: usize) -> usize {
	assert!(stride >= 1, "stride must be at least one");
	let mut lines = std::collections::BTreeSet::new();
	let mut i = 0;
	while i < length {
		lines.insert(i / line_elems);
		i += stride;
	}
	lines.len()
}

/// How many accesses a walk makes, which is ceiling(length / stride).
pub fn accesses(stride: usize, length: usize) -> usize {
	if length == 0 {
		0
	} else {
		length.div_ceil(stride)
	}
}

/// Cache lines touched per access. Small strides ride one line; a stride at or past
/// the line size touches a fresh line every time, which is the cliff.
pub fn lines_per_access(stride: usize, length: usize, line_elems: usize) -> f64 {
	let a = accesses(stride, length);
	if a == 0 {
		0.0
	} else {
		lines_touched(stride, length, line_elems) as f64 / a as f64
	}
}

/// Run the model over a set of strides, as a sweep harness would.
pub fn stride_sweep(length: usize, line_elems: usize, strides: &[usize]) -> Vec<(usize, f64)> {
	strides.iter().map(|&s| (s, lines_per_access(s, length, line_elems))).collect()
}

/// A counter sharded one cache line per thread, summed only on read.
pub struct ShardedCounter {
	slots: Vec<PaddedAtomic>,
}

impl ShardedCounter {
	pub fn new(shards: usize) -> Self {
		assert!(shards >= 1, "need at least one shard");
		Self { slots: (0..shards).map(|_| PaddedAtomic::new(0)).collect() }
	}

	pub fn add(&self, shard: usize, value: u64) {
		self.slots[shard % self.slots.len()].0.fetch_add(value, Ordering::Relaxed);
	}

	pub fn sum(&self) -> u64 {
		self.slots.iter().map(|s| s.get()).sum()
	}

	/// How many bytes a slot occupies. Padded to a full line, so it is `CACHE_LINE`.
	pub fn slot_bytes(&self) -> usize {
		std::mem::size_of::<PaddedAtomic>()
	}
}

/// Each thread owns one shard, so no two threads touch the same cache line.
pub fn hammer_sharded(counter: &Arc<ShardedCounter>, threads: usize, per_thread: u64) {
	let mut handles = Vec::with_capacity(threads);
	for shard in 0..threads {
		let c = Arc::clone(counter);
		handles.push(thread::spawn(move || c.add(shard, per_thread)));
	}
	for h in handles {
		h.join().expect("a counter thread panicked");
	}
}

/// A median and a high percentile, the two numbers a latency report needs.
#[derive(Debug, PartialEq, Eq)]
pub struct Stats {
	pub median: u64,
	pub p99: u64,
}

/// Sort the samples and report the median and the 99th percentile.
pub fn summarize(samples: &mut Vec<u64>) -> Stats {
	assert!(!samples.is_empty(), "need at least one sample");
	samples.sort_unstable();
	let n = samples.len();
	let median = samples[n / 2];
	// The 99th percentile: the smallest index whose rank covers 99 percent.
	let idx = ((n * 99).div_ceil(100)).saturating_sub(1).min(n - 1);
	Stats { median, p99: samples[idx] }
}
