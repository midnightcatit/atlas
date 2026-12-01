//! Pin the feed handler to a known byte stream and an exact decoded book, confirm
//! a sequence gap is detected and not applied, and check per-stage timing against
//! a step clock so the numbers are exact.

use trading_path::{
	decode_stream, encode_message, process_stream, OrderBook, SeqStatus, Sequencer, MsgType,
};

fn known_stream() -> Vec<u8> {
	let mut buf = Vec::new();
	buf.extend(encode_message(1, MsgType::Add, 100, 1_000, 50));
	buf.extend(encode_message(2, MsgType::Add, 101, 1_010, 30));
	buf.extend(encode_message(3, MsgType::Execute, 100, 0, 20));
	buf.extend(encode_message(4, MsgType::Cancel, 101, 0, 0));
	buf
}

#[test]
fn decode_reads_the_wire_format_exactly() {
	let msgs = decode_stream(&known_stream());
	assert_eq!(msgs.len(), 4);
	assert_eq!(msgs[0], trading_path::Message { seq: 1, kind: MsgType::Add, order_id: 100, price: 1_000, size: 50 });
	assert_eq!(msgs[2].kind, MsgType::Execute);
	assert_eq!(msgs[3].kind, MsgType::Cancel);
}

#[test]
fn the_book_applies_add_execute_and_cancel() {
	let mut book = OrderBook::default();
	let mut seq = Sequencer::new();
	process_stream(&known_stream(), &mut book, &mut seq, || 0);

	// Order 100 was reduced from 50 to 30, order 101 was cancelled.
	assert_eq!(book.get(100).unwrap().size, 30);
	assert_eq!(book.get(100).unwrap().price, 1_000);
	assert!(book.get(101).is_none());
	assert_eq!(book.len(), 1);
}

#[test]
fn a_gap_is_flagged_and_not_applied() {
	let mut seq = Sequencer::new();
	assert_eq!(seq.check(1), SeqStatus::Ok);
	assert_eq!(seq.check(2), SeqStatus::Ok);
	// Sequence 3 is missing.
	assert_eq!(seq.check(4), SeqStatus::Gap);
	assert_eq!(seq.gaps(), &[(3, 3)]);

	// A late copy of 2 is a duplicate, never re-applied.
	assert_eq!(seq.check(2), SeqStatus::Duplicate);
}

#[test]
fn a_gap_message_is_skipped_by_the_pipeline() {
	// Sequence 2 is missing, so message 3 must not reach the book.
	let mut buf = Vec::new();
	buf.extend(encode_message(1, MsgType::Add, 100, 1_000, 50));
	buf.extend(encode_message(3, MsgType::Add, 300, 1_030, 10));

	let mut book = OrderBook::default();
	let mut seq = Sequencer::new();
	process_stream(&buf, &mut book, &mut seq, || 0);

	assert_eq!(book.len(), 1, "only the in-sequence add should be applied");
	assert!(book.get(100).is_some());
	assert!(book.get(300).is_none(), "the out-of-sequence add must be skipped");
}

#[test]
fn per_stage_timing_is_exact_with_a_step_clock() {
	let mut ticks = 0u64;
	let mut clock = move || {
		ticks += 10;
		ticks
	};

	let mut book = OrderBook::default();
	let mut seq = Sequencer::new();
	let times = process_stream(&known_stream(), &mut book, &mut seq, &mut clock);

	// Four messages: one decode span, four sequencer spans, four update spans.
	assert_eq!(times.decode, 10);
	assert_eq!(times.sequencer, 40);
	assert_eq!(times.update, 40);
}
