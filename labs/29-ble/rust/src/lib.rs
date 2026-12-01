//! Lab 29: a Bluetooth Low Energy connection interval model.
//!
//! A BLE link is a schedule, not a pipe. Both sides agree on a connection interval,
//! wake at each connection event, exchange a small packet each way, and sleep in
//! between. This lab turns that schedule into the two numbers an application feels:
//! the goodput, from how many packets fit in an event, and the latency, from how long
//! it waits for the next event.

/// The shortest connection interval, in microseconds.
pub const MIN_INTERVAL_US: u32 = 7_500;
/// The longest connection interval, in microseconds.
pub const MAX_INTERVAL_US: u32 = 4_000_000;
/// The interval must be a multiple of this, in microseconds.
pub const INTERVAL_STEP_US: u32 = 1_250;
/// The default BLE payload, in bytes.
pub const DEFAULT_PAYLOAD: usize = 20;
/// The payload with data length extension, in bytes.
pub const DLE_PAYLOAD: usize = 251;
/// Fixed per-packet overhead at LE 1M: preamble, access address, header, and CRC.
pub const PACKET_OVERHEAD: usize = 10;
/// Time in an event lost to the interframe space and packet spacing, in microseconds.
pub const EVENT_OVERHEAD_US: f64 = 150.0;

/// Whether an interval is one the standard allows: in range and on the step.
pub fn valid_interval(us: u32) -> bool {
	(MIN_INTERVAL_US..=MAX_INTERVAL_US).contains(&us) && us % INTERVAL_STEP_US == 0
}

/// Air time of one packet in microseconds, for a payload and a rate in megabits per
/// second. The overhead bytes are included, because they are sent either way.
pub fn packet_time_us(payload: usize, phy_mbps: f64) -> f64 {
	((payload + PACKET_OVERHEAD) as f64 * 8.0) / phy_mbps
}

/// Packets exchanged per connection event. Each exchange is a poll and a reply, so it
/// costs two packet times, and at least one exchange is always attempted.
pub fn packets_per_event(payload: usize, interval_us: u32, phy_mbps: f64) -> usize {
	let budget = interval_us as f64 - EVENT_OVERHEAD_US;
	let per_exchange = 2.0 * packet_time_us(payload, phy_mbps);
	let n = (budget / per_exchange).floor();
	if n < 1.0 {
		1
	} else {
		n as usize
	}
}

/// Goodput in kilobits per second for a payload, an interval, and a rate.
pub fn throughput_kbps(payload: usize, interval_us: u32, phy_mbps: f64) -> f64 {
	let packets = packets_per_event(payload, interval_us, phy_mbps) as f64;
	(packets * payload as f64 * 8.0) / (interval_us as f64 / 1_000_000.0) / 1000.0
}

/// The wait for one exchange, in microseconds: the next event at which the peripheral
/// answers is interval times (slave latency + 1) away.
pub fn latency_us(interval_us: u32, slave_latency: u32) -> u64 {
	interval_us as u64 * (slave_latency as u64 + 1)
}
