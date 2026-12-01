//! Pin the ring's order and count to values worked out by hand, and run a real
//! producer and consumer thread at once to show the hand-off never loses or
//! reorders a value.

use lock_free_ring_buffer::SpscRing;
use std::hint::spin_loop;
use std::sync::Arc;

#[test]
fn values_come_out_in_the_order_they_went_in() {
	let ring = SpscRing::new(8);
	for i in 1..=5 {
		assert!(ring.push(i));
	}
	for i in 1..=5 {
		assert_eq!(ring.pop(), Some(i));
	}
	assert!(ring.pop().is_none());
}

#[test]
fn a_full_ring_refuses_and_an_empty_ring_returns_none() {
	let ring = SpscRing::new(4);
	assert!(ring.push(10));
	assert!(ring.push(11));
	assert!(ring.push(12));
	assert!(ring.push(13));
	assert!(!ring.push(14), "a full ring must refuse, not overwrite");
	assert_eq!(ring.len(), 4);
	assert_eq!(ring.pop(), Some(10));
	assert!(ring.push(14), "room appeared, so push must succeed again");
}

#[test]
fn wrapping_many_times_preserves_every_value() {
	let ring = SpscRing::new(4);
	let mut next_out = 0u64;
	// Push and pop in a pattern that wraps the four-slot ring dozens of times.
	for i in 0..100u64 {
		assert!(ring.push(i));
		if ring.len() == ring.capacity() {
			assert_eq!(ring.pop(), Some(next_out));
			next_out += 1;
		}
	}
	while let Some(v) = ring.pop() {
		assert_eq!(v, next_out);
		next_out += 1;
	}
	assert_eq!(next_out, 100);
}

#[test]
fn the_len_tracks_a_hand_stepped_sequence() {
	let ring = SpscRing::new(8);
	assert!(ring.is_empty());
	assert_eq!(ring.len(), 0);
	ring.push(1);
	ring.push(2);
	ring.push(3);
	assert_eq!(ring.len(), 3);
	ring.pop();
	ring.pop();
	assert_eq!(ring.len(), 1);
	assert!(!ring.is_empty());
}

#[test]
#[should_panic(expected = "power of two")]
fn a_non_power_of_two_capacity_is_rejected() {
	let _ = SpscRing::new(3);
}

#[test]
fn a_producer_and_consumer_thread_never_lose_or_reorder() {
	let ring = Arc::new(SpscRing::new(1024));
	let n = 100_000u64;

	let producer = {
		let ring = Arc::clone(&ring);
		std::thread::spawn(move || {
			let mut i = 0;
			while i < n {
				if ring.push(i) {
					i += 1;
				} else {
					spin_loop();
				}
			}
		})
	};

	let mut got = Vec::with_capacity(n as usize);
	while got.len() < n as usize {
		match ring.pop() {
			Some(v) => got.push(v),
			None => spin_loop(),
		}
	}
	producer.join().unwrap();

	assert_eq!(got.len(), n as usize);
	for (i, &v) in got.iter().enumerate() {
		assert_eq!(v, i as u64, "value lost or reordered at {i}");
	}
}
