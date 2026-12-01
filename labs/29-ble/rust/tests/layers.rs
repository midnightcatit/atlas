//! Pin the packet time to the arithmetic, the throughput to rise with a faster
//! physical layer, the latency to one interval, and an out-of-range interval to a
//! rejection.

use ble::{
	latency_us, packet_time_us, packets_per_event, throughput_kbps, valid_interval, DLE_PAYLOAD,
	INTERVAL_STEP_US, MAX_INTERVAL_US, MIN_INTERVAL_US,
};

fn close(a: f64, b: f64, tol: f64) -> bool {
	(a - b).abs() <= tol
}

#[test]
fn only_legal_intervals_are_accepted() {
	assert!(valid_interval(MIN_INTERVAL_US));
	assert!(valid_interval(MAX_INTERVAL_US));
	assert!(valid_interval(30_000));
	assert!(!valid_interval(MIN_INTERVAL_US - INTERVAL_STEP_US));
	assert!(!valid_interval(MAX_INTERVAL_US + INTERVAL_STEP_US));
	assert!(!valid_interval(7_501));
}

#[test]
fn packet_time_counts_the_overhead() {
	// Twenty byte payload, ten overhead bytes, at one megabit per second.
	assert!(close(packet_time_us(20, 1.0), 240.0, 1e-9));
	// Data length extension at two megabit per second.
	assert!(close(packet_time_us(DLE_PAYLOAD, 2.0), 1044.0, 1e-9));
}

#[test]
fn a_faster_physical_layer_carries_more() {
	let slow = throughput_kbps(DLE_PAYLOAD, 7_500, 1.0);
	let fast = throughput_kbps(DLE_PAYLOAD, 7_500, 2.0);
	assert!(fast > slow, "slow {slow}, fast {fast}");
	assert!(fast > 700.0, "fast {fast}");
}

#[test]
fn the_latency_is_the_interval() {
	assert_eq!(latency_us(7_500, 0), 7_500);
	assert_eq!(latency_us(30_000, 4), 150_000);
}

#[test]
fn more_packets_fit_in_a_longer_event() {
	let short = packets_per_event(DLE_PAYLOAD, 7_500, 2.0);
	let long = packets_per_event(DLE_PAYLOAD, 30_000, 2.0);
	assert!(long > short, "short {short}, long {long}");
	assert!(short >= 1);
}

#[test]
fn a_longer_interval_lowers_the_overhead_fraction() {
	// More payload per wakeup as the interval grows, since the fixed event overhead is
	// amortised over more time.
	let short = throughput_kbps(DLE_PAYLOAD, 7_500, 1.0);
	let long = throughput_kbps(DLE_PAYLOAD, 30_000, 1.0);
	assert!(long > short, "short {short}, long {long}");
}
