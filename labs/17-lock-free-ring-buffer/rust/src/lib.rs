//! Lab 17: a single-producer single-consumer ring buffer.
//!
//! A fixed array of power-of-two slots and two free-running cursors. The producer
//! writes a value into `write & mask` and then publishes `write` with Release; the
//! consumer loads `write` with Acquire, reads the value, and publishes `read` with
//! Release. Each cursor is written by exactly one side, so no lock and no
//! compare-and-swap are needed. Slots are `AtomicU64`, which keeps the whole thing
//! in safe Rust: there is no uninitialized or aliased memory to reason about.

use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};

/// A bounded single-producer single-consumer ring buffer of `u64` values.
pub struct SpscRing {
	mask: usize,
	slots: Vec<AtomicU64>,
	write: AtomicUsize,
	read: AtomicUsize,
}

impl SpscRing {
	/// Build a ring of the given capacity, which must be a power of two.
	pub fn new(capacity: usize) -> Self {
		assert!(capacity > 0, "capacity must be positive");
		assert!(capacity.is_power_of_two(), "capacity must be a power of two");
		Self {
			mask: capacity - 1,
			slots: (0..capacity).map(|_| AtomicU64::new(0)).collect(),
			write: AtomicUsize::new(0),
			read: AtomicUsize::new(0),
		}
	}

	pub fn capacity(&self) -> usize {
		self.mask + 1
	}

	/// How many values are currently in the ring.
	pub fn len(&self) -> usize {
		let w = self.write.load(Ordering::Acquire);
		let r = self.read.load(Ordering::Acquire);
		w - r
	}

	pub fn is_empty(&self) -> bool {
		self.len() == 0
	}

	pub fn is_full(&self) -> bool {
		self.len() == self.capacity()
	}

	/// Push a value. Returns false and changes nothing when the ring is full.
	pub fn push(&self, value: u64) -> bool {
		let w = self.write.load(Ordering::Relaxed);
		let r = self.read.load(Ordering::Acquire);
		if w - r >= self.capacity() {
			return false;
		}
		self.slots[w & self.mask].store(value, Ordering::Relaxed);
		// Release: the value store above must be visible before the cursor moves.
		self.write.store(w + 1, Ordering::Release);
		true
	}

	/// Pop the oldest value, or None when the ring is empty.
	pub fn pop(&self) -> Option<u64> {
		let r = self.read.load(Ordering::Relaxed);
		// Acquire: any value written before the matching release is now visible.
		let w = self.write.load(Ordering::Acquire);
		if r == w {
			return None;
		}
		let value = self.slots[r & self.mask].load(Ordering::Relaxed);
		self.read.store(r + 1, Ordering::Release);
		Some(value)
	}
}
