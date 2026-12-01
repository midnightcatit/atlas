//! Lab 20: a feed-handler pipeline.
//!
//! A small length-prefixed binary market-data stream is decoded, sequenced, and
//! applied to an order book, with the time spent in each stage measured. The
//! format is an unsigned sequence number, a one-byte type, and an order id, price,
//! and size, all big-endian. The sequencer flags a gap rather than applying it,
//! which is how a lost multicast packet is caught.

use std::collections::BTreeMap;

/// The message types this feed carries.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MsgType {
	Add,
	Execute,
	Cancel,
}

/// One decoded market-data message.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Message {
	pub seq: u32,
	pub kind: MsgType,
	pub order_id: u32,
	pub price: u32,
	pub size: u32,
}

/// Encode one message as a length-prefixed frame.
pub fn encode_message(seq: u32, kind: MsgType, order_id: u32, price: u32, size: u32) -> Vec<u8> {
	let mut out = Vec::with_capacity(19);
	let payload_len: u16 = 17;
	out.extend_from_slice(&payload_len.to_be_bytes());
	out.extend_from_slice(&seq.to_be_bytes());
	out.push(match kind {
		MsgType::Add => b'A',
		MsgType::Execute => b'E',
		MsgType::Cancel => b'X',
	});
	out.extend_from_slice(&order_id.to_be_bytes());
	out.extend_from_slice(&price.to_be_bytes());
	out.extend_from_slice(&size.to_be_bytes());
	out
}

fn be_u32(buf: &[u8], at: usize) -> u32 {
	u32::from_be_bytes([buf[at], buf[at + 1], buf[at + 2], buf[at + 3]])
}

/// Decode a whole length-prefixed stream in one pass.
pub fn decode_stream(buf: &[u8]) -> Vec<Message> {
	let mut out = Vec::new();
	let mut i = 0;
	while i + 2 <= buf.len() {
		let len = u16::from_be_bytes([buf[i], buf[i + 1]]) as usize;
		i += 2;
		if i + len > buf.len() {
			break;
		}
		let seq = be_u32(buf, i);
		let kind = match buf[i + 4] {
			b'A' => MsgType::Add,
			b'E' => MsgType::Execute,
			_ => MsgType::Cancel,
		};
		let order_id = be_u32(buf, i + 5);
		let price = be_u32(buf, i + 9);
		let size = be_u32(buf, i + 13);
		out.push(Message { seq, kind, order_id, price, size });
		i += len;
	}
	out
}

/// What the sequencer decided about an incoming sequence number.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SeqStatus {
	Ok,
	Gap,
	Duplicate,
}

/// Tracks the next expected sequence number and records any gap.
#[derive(Default)]
pub struct Sequencer {
	expected: u32,
	gaps: Vec<(u32, u32)>,
}

impl Sequencer {
	/// A sequencer that expects sequence number 1 first.
	pub fn new() -> Self {
		Self { expected: 1, gaps: Vec::new() }
	}

	pub fn check(&mut self, seq: u32) -> SeqStatus {
		if seq == self.expected {
			self.expected += 1;
			SeqStatus::Ok
		} else if seq > self.expected {
			self.gaps.push((self.expected, seq - 1));
			self.expected = seq + 1;
			SeqStatus::Gap
		} else {
			SeqStatus::Duplicate
		}
	}

	pub fn gaps(&self) -> &[(u32, u32)] {
		&self.gaps
	}
}

/// A resting order: its price and remaining size.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Resting {
	pub price: u32,
	pub size: u32,
}

/// The order book, keyed by order id.
#[derive(Default)]
pub struct OrderBook {
	orders: BTreeMap<u32, Resting>,
}

impl OrderBook {
	pub fn apply(&mut self, m: &Message) {
		match m.kind {
			MsgType::Add => {
				self.orders.insert(m.order_id, Resting { price: m.price, size: m.size });
			}
			MsgType::Execute => {
				if let Some(r) = self.orders.get_mut(&m.order_id) {
					r.size = r.size.saturating_sub(m.size);
					if r.size == 0 {
						self.orders.remove(&m.order_id);
					}
				}
			}
			MsgType::Cancel => {
				self.orders.remove(&m.order_id);
			}
		}
	}

	pub fn get(&self, order_id: u32) -> Option<&Resting> {
		self.orders.get(&order_id)
	}

	pub fn len(&self) -> usize {
		self.orders.len()
	}

	pub fn is_empty(&self) -> bool {
		self.orders.is_empty()
	}
}

/// Per-stage nanosecond totals from running a stream through the pipeline.
#[derive(Default, Debug, PartialEq, Eq)]
pub struct StageTimes {
	pub decode: u64,
	pub sequencer: u64,
	pub update: u64,
}

/// Run a byte stream through decode, sequencing, and book update, timing each
/// stage with the supplied clock. A gap is detected and skipped, never applied.
pub fn process_stream<F: FnMut() -> u64>(
	buf: &[u8],
	book: &mut OrderBook,
	seq: &mut Sequencer,
	mut clock: F,
) -> StageTimes {
	let mut times = StageTimes::default();

	let t = clock();
	let msgs = decode_stream(buf);
	times.decode = clock() - t;

	for m in &msgs {
		let t = clock();
		let status = seq.check(m.seq);
		times.sequencer += clock() - t;

		if status != SeqStatus::Ok {
			continue;
		}
		let t = clock();
		book.apply(m);
		times.update += clock() - t;
	}
	times
}
