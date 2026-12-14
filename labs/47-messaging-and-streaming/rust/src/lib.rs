//! Lab 47: an at-least-once queue with an idempotent consumer.
//!
//! A queue that acknowledges after the consumer has processed a message can deliver
//! the same message twice, because the acknowledgement can be lost on the way back.
//! The guarantee is at-least-once, and the fix is on the consumer side: an
//! idempotency key stored with the effect, so a redelivery is recognised and changes
//! nothing. This module models a bounded broker with a retry limit and a
//! dead-letter path, a worker that acknowledges only after processing, and an
//! append-only log with per-consumer offsets for the streaming side.

use std::collections::HashSet;

#[derive(Clone, Debug, PartialEq)]
pub struct Message {
	pub key: String,
	pub payload: String,
	pub deliveries: u32,
}

impl Message {
	pub fn new(key: &str, payload: &str) -> Self {
		Message {
			key: key.to_string(),
			payload: payload.to_string(),
			deliveries: 0,
		}
	}
}

#[derive(Debug)]
pub struct Broker {
	pub queue: Vec<Message>,
	pub dlq: Vec<Message>,
	pub capacity: usize,
	pub max_retries: u32,
	pub produced: u64,
}

impl Broker {
	pub fn new(capacity: usize, max_retries: u32) -> Self {
		Broker {
			queue: Vec::new(),
			dlq: Vec::new(),
			capacity,
			max_retries,
			produced: 0,
		}
	}

	/// Return false when the queue is full, which is the backpressure signal.
	pub fn produce(&mut self, m: Message) -> bool {
		if self.queue.len() >= self.capacity {
			return false;
		}
		self.queue.push(m);
		self.produced += 1;
		true
	}

	pub fn take(&mut self) -> Option<Message> {
		if self.queue.is_empty() {
			None
		} else {
			Some(self.queue.remove(0))
		}
	}

	/// The message is gone once taken and acknowledged.
	pub fn ack(&mut self, _m: Message) {}

	/// Redeliver, or move to the dead-letter queue past the retry limit.
	pub fn nack(&mut self, m: Message) {
		if m.deliveries >= self.max_retries {
			self.dlq.push(m);
		} else {
			self.queue.push(m);
		}
	}
}

#[derive(Debug, Default)]
pub struct Worker {
	pub idempotent: bool,
	pub seen: HashSet<String>,
	pub applied: u64,
	pub duplicates: u64,
	pub delivered: u64,
}

impl Worker {
	pub fn new(idempotent: bool) -> Self {
		Worker {
			idempotent,
			..Default::default()
		}
	}

	/// Drain the queue, losing the first acknowledgement of each message when asked.
	/// `fail` names keys whose handler always fails, to exercise the dead-letter path.
	pub fn deliver_all(&mut self, broker: &mut Broker, ack_lost: bool, fail: &HashSet<String>) {
		while let Some(mut m) = broker.take() {
			m.deliveries += 1;
			self.delivered += 1;
			if fail.contains(&m.key) {
				broker.nack(m);
				continue;
			}
			if self.idempotent && self.seen.contains(&m.key) {
				self.duplicates += 1;
			} else {
				self.seen.insert(m.key.clone());
				self.applied += 1;
			}
			if ack_lost && m.deliveries == 1 {
				broker.nack(m);
			} else {
				broker.ack(m);
			}
		}
	}
}

#[derive(Debug, Default)]
pub struct Stream {
	pub log: Vec<Message>,
}

impl Stream {
	pub fn append(&mut self, m: Message) {
		self.log.push(m);
	}

	/// Read up to `count` from `offset`, returning the chunk and the next offset.
	pub fn read(&self, offset: usize, count: usize) -> (Vec<Message>, usize) {
		let start = offset.min(self.log.len());
		let end = (start + count).min(self.log.len());
		let chunk = self.log[start..end].to_vec();
		let next = start + chunk.len();
		(chunk, next)
	}
}
