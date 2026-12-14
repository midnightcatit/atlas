//! Lab 42: an availability calculator over zones, and a round-trip estimate.
//!
//! Two things this module claims, that redundancy multiplies the nines and that
//! distance sets a floor on latency, are things you can compute and count. The
//! availability functions treat a zone's uptime as a probability and combine
//! independent zones; the correlated version adds a shared failure that can take
//! every zone at once. The round-trip function turns a distance into a floor set
//! by the speed of light in fibre.

/// Light travels through fibre at roughly two thirds of its speed in a vacuum,
/// about 200,000 km/s. A round trip covers the distance twice.
pub const FIBRE_KM_PER_SECOND: f64 = 200_000.0;

/// Minutes in a year, for turning an availability into a downtime.
pub const MINUTES_PER_YEAR: f64 = 365.0 * 24.0 * 60.0;

/// Uptime when every zone fails on its own.
///
/// A zone is down with probability `1 - per_zone`. The system is down only when
/// every zone is down, so the downtime probabilities multiply.
pub fn availability_independent(per_zone: f64, zones: u32) -> f64 {
	assert!(zones >= 1, "there must be at least one zone");
	assert!((0.0..=1.0).contains(&per_zone), "per_zone is a probability");
	1.0 - (1.0 - per_zone).powi(zones as i32)
}

/// Uptime when a shared event can take every zone at once.
///
/// `shared_failure` is the probability of an event, such as one power feed or
/// one control plane, that downs all zones together. Absent that event, the
/// zones fail independently.
pub fn availability_correlated(per_zone: f64, zones: u32, shared_failure: f64) -> f64 {
	assert!((0.0..=1.0).contains(&shared_failure), "shared_failure is a probability");
	let all_down = shared_failure + (1.0 - shared_failure) * (1.0 - per_zone).powi(zones as i32);
	1.0 - all_down
}

/// The expected downtime a year for an availability, in minutes.
pub fn downtime_minutes_per_year(availability: f64) -> f64 {
	(1.0 - availability) * MINUTES_PER_YEAR
}

/// A floor on the round trip across a distance, in milliseconds.
///
/// This is the speed of light in fibre and nothing else: no switches, no
/// queueing, no processing. Real latency is above this, never below it.
pub fn round_trip_ms(distance_km: f64) -> f64 {
	assert!(distance_km >= 0.0, "distance cannot be negative");
	2.0 * distance_km / FIBRE_KM_PER_SECOND * 1000.0
}
