//! Pin the pool to a known allocation count and confirm a freed block is reused,
//! then check the first-touch placement for a split layout and a single-touch one.

use numa_memory_pools::{first_touch, remote_accesses, MemoryPool};

#[test]
fn alloc_hands_out_every_block_then_stops() {
	let mut pool = MemoryPool::new(64, 4);
	let a = pool.alloc().unwrap();
	let b = pool.alloc().unwrap();
	let c = pool.alloc().unwrap();
	let d = pool.alloc().unwrap();
	assert_eq!(pool.available(), 0);
	assert_eq!(pool.in_use(), 4);
	// Distinct blocks, no aliasing.
	let mut seen = [a, b, c, d];
	seen.sort_unstable();
	assert_eq!(seen, [0, 1, 2, 3]);
	assert_eq!(pool.alloc(), None, "an exhausted pool must refuse");
	assert_eq!(pool.allocations(), 4);
}

#[test]
fn a_freed_block_is_reused_before_any_new_one() {
	let mut pool = MemoryPool::new(64, 3);
	let a = pool.alloc().unwrap();
	let _b = pool.alloc().unwrap();
	let _c = pool.alloc().unwrap();
	assert_eq!(pool.alloc(), None);
	pool.free(a);
	assert_eq!(pool.available(), 1);
	// The next alloc must hand back the block just freed.
	assert_eq!(pool.alloc(), Some(a));
	assert_eq!(pool.allocations(), 4);
}

#[test]
fn block_addresses_are_index_times_block_size() {
	let pool = MemoryPool::new(128, 8);
	assert_eq!(pool.block_address(0), 0);
	assert_eq!(pool.block_address(3), 384);
	assert_eq!(pool.block_size(), 128);
}

#[test]
#[should_panic(expected = "not checked out")]
fn freeing_a_block_twice_panics() {
	let mut pool = MemoryPool::new(64, 2);
	let a = pool.alloc().unwrap();
	pool.free(a);
	pool.free(a);
}

#[test]
fn split_first_touch_is_all_local() {
	// Four pages, first two touched by node 0, last two by node 1.
	let setup = [(0, 0), (1, 0), (2, 1), (3, 1)];
	let home = first_touch(&setup);
	// Later reads by the owning node: all local.
	let reads = [(0, 0), (1, 0), (2, 1), (3, 1)];
	assert_eq!(remote_accesses(&reads, &home), 0);
}

#[test]
fn single_first_touch_forces_remote_reads() {
	// Node 0 writes every page, then node 1 reads the second half.
	let setup = [(0, 0), (1, 0), (2, 0), (3, 0)];
	let home = first_touch(&setup);
	let reads = [(0, 1), (1, 1), (2, 1), (3, 1)];
	assert_eq!(remote_accesses(&reads, &home), 4);
}
