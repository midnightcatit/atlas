//! Lab 30: a cellular handover and round trip model.
//!
//! A cellular round trip is mostly machinery, not distance. This lab builds the budget
//! term by term: propagation from the speed of light, then the device, the scheduler,
//! the radio processing, the transport, and the core. It also models the gap a session
//! survives when the phone moves to another base station, summed from the signalling
//! that makes the move happen.

/// How far light travels in one microsecond, in kilometres, so a distance gives a delay.
pub const LIGHT_US_PER_KM: f64 = 3.3356;

/// A one-way propagation delay in microseconds for a distance in kilometres.
pub fn propagation_us(distance_km: f64) -> f64 {
	distance_km * LIGHT_US_PER_KM
}

/// A round trip latency budget, each term in microseconds.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Budget {
	pub device_us: f64,
	pub scheduling_us: f64,
	pub radio_us: f64,
	pub transport_us: f64,
	pub core_us: f64,
}

impl Budget {
	/// An LTE-like budget with a one millisecond scheduling period.
	pub fn lte() -> Self {
		Budget {
			device_us: 1_500.0,
			scheduling_us: 2_000.0,
			radio_us: 8_000.0,
			transport_us: 5_000.0,
			core_us: 6_000.0,
		}
	}

	/// A 5G-like budget with a shorter scheduling period.
	pub fn nr() -> Self {
		Budget {
			device_us: 1_000.0,
			scheduling_us: 500.0,
			radio_us: 4_000.0,
			transport_us: 2_500.0,
			core_us: 3_000.0,
		}
	}
}

/// The round trip an application sees: propagation both ways plus every term of the
/// budget.
pub fn round_trip_us(budget: &Budget, distance_km: f64) -> f64 {
	2.0 * propagation_us(distance_km)
		+ budget.device_us
		+ budget.scheduling_us
		+ budget.radio_us
		+ budget.transport_us
		+ budget.core_us
}

/// The pieces of a handover, each in microseconds.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Handover {
	pub measure_us: u64,
	pub signalling_us: u64,
	pub reconfig_us: u64,
	pub rach_us: u64,
}

/// How long the phone is off the air during a handover.
pub fn interruption_us(handover: &Handover) -> u64 {
	handover.measure_us + handover.signalling_us + handover.reconfig_us + handover.rach_us
}
