//! Pin the ordering model to the outcomes the module claims, and the counter to an
//! exact total, so a lost update fails the run.

use memodel::{hammer, hammer_sharded, Counter, ShardedCounter, StoreBuffer};
use std::sync::Arc;

#[test]
fn unordered_publish_lets_a_reader_see_the_flag_before_the_payload() {
	let mut buf = StoreBuffer::new();
	buf.produce();
	// Without a release, the payload is still in the buffer.
	assert_eq!(buf.reader_sees(), (0, 1));
}

#[test]
fn release_then_acquire_orders_the_payload_before_the_flag() {
	let mut buf = StoreBuffer::new();
	buf.produce();
	buf.release();
	assert_eq!(buf.reader_sees(), (1, 1));

	// An acquire on the reader side has the same effect on visibility.
	let mut buf2 = StoreBuffer::new();
	buf2.produce();
	buf2.acquire();
	assert_eq!(buf2.reader_sees(), (1, 1));
}

#[test]
fn atomic_counter_loses_no_increments() {
	let counter = Arc::new(Counter::new());
	hammer(&counter, 4, 25_000);
	assert_eq!(counter.get(), 100_000);
}

#[test]
fn sharded_counter_sums_to_the_same_total() {
	let counter = Arc::new(ShardedCounter::new(4));
	hammer_sharded(&counter, 4, 25_000);
	assert_eq!(counter.sum(), 100_000);
}

#[test]
fn shards_can_be_summed_as_they_are_added() {
	let counter = ShardedCounter::new(3);
	counter.add(0, 5);
	counter.add(1, 7);
	counter.add(2, 11);
	// A shard index wraps, so index 3 lands back on shard 0.
	counter.add(3, 1);
	assert_eq!(counter.sum(), 24);
}
