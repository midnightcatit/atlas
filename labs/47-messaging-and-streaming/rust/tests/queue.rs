//! Pin the at-least-once behaviour to known counts, so the duplicate is shown and the
//! dedupe is checked, and the dead-letter path and the log offsets are verified.

use queue::{Broker, Message, Stream, Worker};
use std::collections::HashSet;

#[test]
fn backpressure_refuses_when_full() {
	let mut b = Broker::new(1, 3);
	assert!(b.produce(Message::new("k1", "a")));
	assert!(!b.produce(Message::new("k2", "b")));
	assert_eq!(b.produced, 1);
}

#[test]
fn a_lost_ack_causes_a_duplicate() {
	let mut b = Broker::new(10, 3);
	for i in 0..3 {
		b.produce(Message::new(&format!("k{i}"), "m"));
	}
	let mut w = Worker::new(false);
	w.deliver_all(&mut b, true, &HashSet::new());
	assert_eq!(b.produced, 3);
	assert_eq!(w.delivered, 6); // each message delivered twice
	assert_eq!(w.applied, 6); // the effect applied twice
	assert_eq!(w.duplicates, 0);
}

#[test]
fn an_idempotent_consumer_applies_once() {
	let mut b = Broker::new(10, 3);
	for i in 0..3 {
		b.produce(Message::new(&format!("k{i}"), "m"));
	}
	let mut w = Worker::new(true);
	w.deliver_all(&mut b, true, &HashSet::new());
	assert_eq!(w.delivered, 6);
	assert_eq!(w.applied, 3); // deduped back to the produced count
	assert_eq!(w.duplicates, 3);
}

#[test]
fn a_failing_message_goes_to_the_dead_letter_queue() {
	let mut b = Broker::new(10, 3);
	b.produce(Message::new("bad", "x"));
	let mut w = Worker::new(true);
	let fail: HashSet<String> = ["bad".to_string()].into_iter().collect();
	w.deliver_all(&mut b, false, &fail);
	assert_eq!(b.dlq.len(), 1);
	assert_eq!(b.dlq[0].key, "bad");
	assert_eq!(w.applied, 0);
	assert_eq!(w.delivered, 3); // retried up to the limit, then set aside
}

#[test]
fn two_groups_read_the_same_log() {
	let mut s = Stream::default();
	for i in 0..4 {
		s.append(Message::new(&format!("k{i}"), "m"));
	}
	let (chunk_a, off_a) = s.read(0, 2);
	let (chunk_b, off_b) = s.read(0, 4);
	assert_eq!(chunk_a.iter().map(|m| m.key.as_str()).collect::<Vec<_>>(), ["k0", "k1"]);
	assert_eq!(off_a, 2);
	assert_eq!(off_b, 4);
	assert_eq!(chunk_b.len(), 4);
}
