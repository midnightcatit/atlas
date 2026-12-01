//! Lab 41: an SLO calculator and a model of the golden signals.
//!
//! An SLO is a target for a service level, and the target is an error budget in
//! disguise. This module turns good and total requests into an availability, a
//! budget, and a burn rate, computes latency percentiles, and summarizes a stream of
//! requests into the four golden signals: traffic, errors, latency, and saturation.
//! The alert rule is the last piece: fire on a burn rate over a threshold.

/// The fraction of requests that succeeded.
pub fn availability(good: u64, total: u64) -> f64 {
	if total == 0 {
		1.0
	} else {
		good as f64 / total as f64
	}
}

/// How many of a window's requests the SLO permits to fail.
pub fn allowed_bad(total: u64, slo: f64) -> f64 {
	(1.0 - slo) * total as f64
}

/// Budget left after this many bad requests. Negative means overspent.
pub fn budget_remaining(total: u64, bad: u64, slo: f64) -> f64 {
	allowed_bad(total, slo) - bad as f64
}

/// How fast the budget is spending: one is steady, ten is ten times the rate.
pub fn burn_rate(bad: u64, total: u64, slo: f64) -> f64 {
	if total == 0 {
		0.0
	} else {
		(bad as f64 / total as f64) / (1.0 - slo)
	}
}

/// Nearest-rank percentile. Empty input gives zero.
pub fn percentile(values: &[f64], p: f64) -> f64 {
	if values.is_empty() {
		return 0.0;
	}
	let mut ordered = values.to_vec();
	ordered.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
	let rank = ((p / 100.0) * ordered.len() as f64).ceil() as usize;
	let index = rank.saturating_sub(1).min(ordered.len() - 1);
	ordered[index]
}

/// Fire when the burn rate is at or above the threshold.
pub fn should_alert(rate: f64, threshold: f64) -> bool {
	rate >= threshold
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Signals {
	pub requests: usize,
	pub traffic_per_s: f64,
	pub errors: u64,
	pub error_rate: f64,
	pub p50: f64,
	pub p99: f64,
	pub saturation: f64,
}

/// Summarize a window into the four golden signals.
pub fn summarize(
	latencies: &[f64],
	errors: u64,
	window_s: f64,
	queue_depth: f64,
	capacity: f64,
) -> Signals {
	let requests = latencies.len();
	let traffic = if window_s == 0.0 { 0.0 } else { requests as f64 / window_s };
	let error_rate = if requests == 0 { 0.0 } else { errors as f64 / requests as f64 };
	let saturation = if capacity == 0.0 { 0.0 } else { queue_depth / capacity };
	Signals {
		requests,
		traffic_per_s: traffic,
		errors,
		error_rate,
		p50: percentile(latencies, 50.0),
		p99: percentile(latencies, 99.0),
		saturation,
	}
}
