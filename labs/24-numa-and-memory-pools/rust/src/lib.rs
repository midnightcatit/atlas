//! Lab 18: a fixed-block memory pool and a first-touch model.
//!
//! The pool pre-allocates one arena and carves it into equal blocks at startup,
//! threading the unused blocks onto a free list. Allocating pops a block and
//! freeing pushes one back, so the hot path never calls a general allocator and
//! never grows, which is what keeps it off the page fault. The first-touch model
//! records where a page lands and counts the accesses that cross to another node.

use std::collections::HashMap;

/// A pool of fixed-size blocks carved from one arena.
pub struct MemoryPool {
	block_size: usize,
	block_count: usize,
	free: Vec<usize>,
	in_use: Vec<bool>,
	allocations: u64,
}

impl MemoryPool {
	/// Build a pool of `block_count` blocks, each `block_size` bytes.
	pub fn new(block_size: usize, block_count: usize) -> Self {
		assert!(block_size > 0, "block size must be positive");
		assert!(block_count > 0, "block count must be positive");
		// The free list starts as every block, stacked so the first alloc is block 0.
		let free = (0..block_count).rev().collect();
		Self {
			block_size,
			block_count,
			free,
			in_use: vec![false; block_count],
			allocations: 0,
		}
	}

	pub fn block_size(&self) -> usize {
		self.block_size
	}

	pub fn block_count(&self) -> usize {
		self.block_count
	}

	/// The byte address of a block, which is just its index times the block size.
	pub fn block_address(&self, block: usize) -> usize {
		block * self.block_size
	}

	pub fn available(&self) -> usize {
		self.free.len()
	}

	pub fn in_use(&self) -> usize {
		self.in_use.iter().filter(|&&b| b).count()
	}

	/// How many allocations this pool has served over its life.
	pub fn allocations(&self) -> u64 {
		self.allocations
	}

	/// Take a block, or None when the pool is exhausted. Never grows, never faults.
	pub fn alloc(&mut self) -> Option<usize> {
		let block = self.free.pop()?;
		self.in_use[block] = true;
		self.allocations += 1;
		Some(block)
	}

	/// Return a block to the pool. Panics if the block was not checked out.
	pub fn free(&mut self, block: usize) {
		assert!(block < self.block_count, "block index out of range");
		assert!(self.in_use[block], "block {block} is not checked out");
		self.in_use[block] = false;
		self.free.push(block);
	}
}

/// The node that owns each page after first touch: the node of the first write.
pub fn first_touch(touches: &[(usize, usize)]) -> HashMap<usize, usize> {
	let mut home = HashMap::new();
	for &(page, node) in touches {
		home.entry(page).or_insert(node);
	}
	home
}

/// How many of the given accesses land on a node other than the page's owner.
pub fn remote_accesses(touches: &[(usize, usize)], home: &HashMap<usize, usize>) -> usize {
	touches
		.iter()
		.filter(|(page, node)| home.get(page).is_some_and(|owner| owner != node))
		.count()
}
