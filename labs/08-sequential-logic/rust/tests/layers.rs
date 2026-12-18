//! Each cell checked on its own, and the state machine checked against the
//! sequence it is supposed to find.

use sequential::*;

#[test]
fn sr_latch_holds_its_value() {
	let mut latch = SrLatch::new();
	latch.drive(true, false);
	assert!(latch.q());
	latch.drive(false, false); // held
	assert!(latch.q());
	latch.drive(false, true);
	assert!(!latch.q());
}

#[test]
fn d_latch_is_transparent_while_enabled() {
	let mut latch = DLatch::new();
	assert!(latch.tick(true, true));
	assert!(!latch.tick(true, false));
	// Closed: the input is ignored.
	assert!(!latch.tick(false, true));
}

#[test]
fn flip_flop_samples_only_on_the_rising_edge() {
	let mut ff = Dff::new();
	assert!(!ff.tick(false, true)); // clock low, no edge
	assert!(ff.tick(true, true)); // rising edge captures 1
	assert!(ff.tick(true, false)); // clock high, no edge, holds
	assert!(ff.tick(false, false)); // falling edge, holds
	assert!(!ff.tick(true, false)); // next rising edge captures 0
}

#[test]
fn register_captures_a_byte_on_the_edge() {
	let mut reg = Register8::new();
	reg.tick(false, 0xab); // no edge yet
	assert_eq!(reg.value(), 0x00);
	reg.tick(true, 0xab);
	assert_eq!(reg.value(), 0xab);
	reg.tick(false, 0x12);
	assert_eq!(reg.value(), 0xab); // held through the low phase
}

#[test]
fn synchronizer_delays_by_its_depth() {
	let mut sync = Synchronizer::new(2);
	assert!(!sync.push(true)); // stage 1
	assert!(sync.push(true)); // reaches stage 2
	assert!(sync.push(false)); // stage 1 drops, stage 2 still high
	assert!(!sync.push(false));
}

#[test]
fn sequence_detector_finds_101() {
	let mut det = SeqDetector::new();
	let input = [true, false, true, true, false, true];
	let out: Vec<bool> = input.iter().map(|&b| det.step(b)).collect();
	assert_eq!(out, vec![false, false, true, false, false, true]);
}
