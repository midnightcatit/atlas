//! Pin the ring to an exact order and drop count, and the copy model to the numbers
//! the module's chart draws.

use ringpath::{produce_n, Path, Ring};

#[test]
fn packets_come_out_in_the_order_they_went_in() {
	let mut ring = Ring::new(4);
	for p in 0..4 {
		assert!(ring.push(p));
	}
	let out: Vec<u64> = std::iter::from_fn(|| ring.pop()).collect();
	assert_eq!(out, vec![0, 1, 2, 3]);
}

#[test]
fn a_full_ring_drops_and_reports_it() {
	let mut ring = Ring::new(4);
	let (pushed, dropped) = produce_n(&mut ring, 6);
	assert_eq!(pushed, 4);
	assert_eq!(dropped, 2);
	assert_eq!(ring.len(), 4);
	assert!(ring.is_full());
}

#[test]
fn the_ring_wraps_and_keeps_the_order() {
	let mut ring = Ring::new(4);
	for p in 0..10u64 {
		assert!(ring.push(p));
		// Consume one each time, so the ring never fills.
		assert_eq!(ring.pop(), Some(p));
	}
	assert!(ring.is_empty());
}

#[test]
fn draining_a_batch_stops_at_the_end() {
	let mut ring = Ring::new(8);
	produce_n(&mut ring, 10); // 8 fit, 2 dropped
	let first = ring.drain(4);
	assert_eq!(first, vec![0, 1, 2, 3]);
	assert_eq!(ring.len(), 4);
	let rest = ring.drain(100);
	assert_eq!(rest, vec![4, 5, 6, 7]);
	assert!(ring.is_empty());
}

#[test]
fn the_copy_model_matches_the_bypass_spectrum() {
	assert_eq!(Path::Socket.copies(), 2);
	assert_eq!(Path::IoUring.copies(), 1);
	assert_eq!(Path::AfXdp.copies(), 1);
	assert_eq!(Path::Dpdk.copies(), 0);
	assert_eq!(Path::Rdma.copies(), 0);
	// Only the plain socket needs a crossing per message.
	assert_eq!(Path::Socket.syscalls_per_message(), 1);
	assert_eq!(Path::IoUring.syscalls_per_message(), 0);
}
