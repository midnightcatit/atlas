//! Lab 13: a single-producer single-consumer packet ring and a copy-count model.
//!
//! The ring is the shared structure at the heart of every bypass path: a producer
//! writes a slot and then publishes its index, a consumer reads the slot and then
//! publishes its own. The copy model turns the receive paths into a number of
//! software copies per byte, so the chart in the module is the same arithmetic as
//! the code.

/// A fixed-capacity ring of packet slots, indexed by a producer and a consumer
/// counter. The counters are the release and acquire points in the real structure;
/// here they are the ordering to get right.
pub struct Ring {
	slots: Vec<u64>,
	mask: usize,
	produced: u64,
	consumed: u64,
}

impl Ring {
	/// Build a ring whose capacity is a power of two, so the wrap is a mask.
	pub fn new(capacity: usize) -> Self {
		assert!(capacity.is_power_of_two(), "capacity must be a power of two");
		Self { slots: vec![0; capacity], mask: capacity - 1, produced: 0, consumed: 0 }
	}

	pub fn capacity(&self) -> usize {
		self.slots.len()
	}

	/// How many slots hold a packet that has not been consumed.
	pub fn len(&self) -> usize {
		(self.produced - self.consumed) as usize
	}

	pub fn is_empty(&self) -> bool {
		self.produced == self.consumed
	}

	pub fn is_full(&self) -> bool {
		self.len() == self.slots.len()
	}

	/// Try to enqueue one packet. Returns false when the ring is full, which is the
	/// backpressure the producer must handle.
	pub fn push(&mut self, packet: u64) -> bool {
		if self.is_full() {
			return false;
		}
		self.slots[(self.produced as usize) & self.mask] = packet;
		// Publish only after the slot is written.
		self.produced += 1;
		true
	}

	/// Dequeue one packet, or None when the ring is empty.
	pub fn pop(&mut self) -> Option<u64> {
		if self.is_empty() {
			return None;
		}
		let packet = self.slots[(self.consumed as usize) & self.mask];
		// Publish only after the slot is read.
		self.consumed += 1;
		Some(packet)
	}

	/// Drain up to `batch` packets in one pass, the poll-mode consumer's loop.
	pub fn drain(&mut self, batch: usize) -> Vec<u64> {
		let mut out = Vec::with_capacity(batch);
		for _ in 0..batch {
			match self.pop() {
				Some(p) => out.push(p),
				None => break,
			}
		}
		out
	}
}

/// Push `packets` (0..n) into the ring and report how many were dropped when it
/// filled. The dropped count is the cost of a producer faster than its consumer.
pub fn produce_n(ring: &mut Ring, packets: u64) -> (u64, u64) {
	let mut pushed = 0;
	let mut dropped = 0;
	for p in 0..packets {
		if ring.push(p) {
			pushed += 1;
		} else {
			dropped += 1;
		}
	}
	(pushed, dropped)
}

/// A receive path, from the full kernel stack to full bypass.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Path {
	Socket,
	IoUring,
	AfXdp,
	Dpdk,
	Rdma,
}

impl Path {
	/// Software copies of each received byte on this path.
	pub fn copies(self) -> u32 {
		match self {
			Path::Socket => 2, // into the socket buffer, then into the app
			Path::IoUring => 1, // one copy, batched submission
			Path::AfXdp => 1,  // zero-copy mode brings this to 0
			Path::Dpdk => 0,   // the app reads the ring directly
			Path::Rdma => 0,   // the card writes into app memory
		}
	}

	/// Kernel crossings per message on this path.
	pub fn syscalls_per_message(self) -> u32 {
		match self {
			Path::Socket => 1, // recv
			Path::IoUring => 0, // batched, amortized over many
			Path::AfXdp => 0,
			Path::Dpdk => 0,
			Path::Rdma => 0,
		}
	}
}
