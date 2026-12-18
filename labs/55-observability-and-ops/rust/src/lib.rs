//! Lab 49: a golden-signals model with an SLO burn-rate alert.
//!
//! Observability is the three signals, and an alert is only as good as the signal it
//! fires on. This module turns a window of requests into the four golden signals, an
//! SLO into an error budget, and a burn rate into a multi-window alert that needs both
//! a short and a long window to fire, so a brief spike does not page anyone.

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Sample {
	pub latency_ms: f64,
	pub ok: bool,
}

/// The fraction of requests that succeeded.
pub fn availability(good: u64, total: u64) -> f64 {
	if total == 0 {
		1.0
	} else {
		good as f64 / total as f64
	}
}

/// How many of a window's requests the SLO permits to fail.
pub fn error_budget(target: f64, total: u64) -> f64 {
	(1.0 - target) * total as f64
}

/// Budget spent per unit of time relative to pace: one is steady, ten is ten times.
pub fn burn_rate(bad: u64, total: u64, target: f64) -> f64 {
	if total == 0 {
		0.0
	} else {
		(bad as f64 / total as f64) / (1.0 - target)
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

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct GoldenSignals {
	pub traffic_per_s: f64,
	pub error_rate: f64,
	pub p50: f64,
	pub p99: f64,
	pub saturation: f64,
}

/// Summarize a window into the four golden signals.
pub fn summarize(
	samples: &[Sample],
	window_s: f64,
	queue_depth: f64,
	capacity: f64,
) -> GoldenSignals {
	let total = samples.len();
	let errors = samples.iter().filter(|s| !s.ok).count();
	let latencies: Vec<f64> = samples.iter().map(|s| s.latency_ms).collect();
	GoldenSignals {
		traffic_per_s: if window_s == 0.0 { 0.0 } else { total as f64 / window_s },
		error_rate: if total == 0 { 0.0 } else { errors as f64 / total as f64 },
		p50: percentile(&latencies, 50.0),
		p99: percentile(&latencies, 99.0),
		saturation: if capacity == 0.0 { 0.0 } else { queue_depth / capacity },
	}
}

/// Fire only when both windows burn above the threshold, so a blip does not page.
pub fn multi_window_alert(long_rate: f64, short_rate: f64, threshold: f64) -> bool {
	long_rate >= threshold && short_rate >= threshold
}
