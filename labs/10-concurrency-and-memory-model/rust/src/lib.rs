//! Lab 10: a memory-ordering model and a lock-free counter.
//!
//! The store buffer is a small deterministic model of the picture in the module:
//! a writer fills its own buffer and then publishes a flag, and a reader can see
//! the flag before the payload unless a release drains the buffer first. The
//! counter is real: several threads hammer an atomic, and the test asserts the
//! total is exact, which a lost update would break.

use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::thread;

/// A writer's store buffer, small enough to reason about.
///
/// `produce` stages a payload write and then a flag write. `reader_sees` returns
/// what another thread could observe: the flag, always, and the payload only if
/// the buffer was drained first. Drain happens on a release store (writer side) or
/// an acquire load (reader side); that is the pairing the memory model defines.
pub struct StoreBuffer {
	pub payload: u64,
	pub flag: u64,
	drained: bool,
}

impl StoreBuffer {
	pub fn new() -> Self {
		Self { payload: 0, flag: 0, drained: false }
	}

	/// Stage the two writes, as `x = 1; flag = 1;` would.
	pub fn produce(&mut self) {
		self.payload = 1;
		self.flag = 1;
		self.drained = false;
	}

	/// A release store: the writer drains its buffer before publishing.
	pub fn release(&mut self) {
		self.drained = true;
	}

	/// An acquire load: observing the flag also pulls in the payload.
	pub fn acquire(&mut self) {
		self.drained = true;
	}

	/// What a second thread can see: the flag, and the payload only if drained.
	pub fn reader_sees(&self) -> (u64, u64) {
		(if self.drained { self.payload } else { 0 }, self.flag)
	}
}

impl Default for StoreBuffer {
	fn default() -> Self {
		Self::new()
	}
}

/// A counter whose increment is a single atomic step, so nothing is lost.
pub struct Counter {
	value: AtomicUsize,
}

impl Counter {
	pub fn new() -> Self {
		Self { value: AtomicUsize::new(0) }
	}

	/// One indivisible increment. Relaxed is enough for a counter nobody reads
	/// until the threads have joined.
	pub fn increment(&self) {
		self.value.fetch_add(1, Ordering::Relaxed);
	}

	pub fn get(&self) -> usize {
		self.value.load(Ordering::Relaxed)
	}
}

impl Default for Counter {
	fn default() -> Self {
		Self::new()
	}
}

/// Increment a shared counter from `threads` threads, `per_thread` times each.
pub fn hammer(counter: &Arc<Counter>, threads: usize, per_thread: usize) {
	let mut handles = Vec::with_capacity(threads);
	for _ in 0..threads {
		let c = Arc::clone(counter);
		handles.push(thread::spawn(move || {
			for _ in 0..per_thread {
				c.increment();
			}
		}));
	}
	for h in handles {
		h.join().expect("a counter thread panicked");
	}
}

/// A counter sharded one slot per thread, summed only on read. This is the trick
/// that keeps threads off each other's cache lines.
pub struct ShardedCounter {
	slots: Vec<AtomicUsize>,
}

impl ShardedCounter {
	pub fn new(shards: usize) -> Self {
		assert!(shards >= 1, "need at least one shard");
		Self { slots: (0..shards).map(|_| AtomicUsize::new(0)).collect() }
	}

	pub fn add(&self, shard: usize, value: usize) {
		self.slots[shard % self.slots.len()].fetch_add(value, Ordering::Relaxed);
	}

	pub fn sum(&self) -> usize {
		self.slots.iter().map(|s| s.load(Ordering::Relaxed)).sum()
	}
}

/// Each thread owns one shard, so no two threads touch the same counter.
pub fn hammer_sharded(counter: &Arc<ShardedCounter>, threads: usize, per_thread: usize) {
	let mut handles = Vec::with_capacity(threads);
	for shard in 0..threads {
		let c = Arc::clone(counter);
		handles.push(thread::spawn(move || {
			c.add(shard, per_thread);
		}));
	}
	for h in handles {
		h.join().expect("a sharded counter thread panicked");
	}
}
