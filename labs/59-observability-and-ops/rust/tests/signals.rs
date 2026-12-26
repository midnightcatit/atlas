//! Pin the golden signals, the budget, the burn rate, and the multi-window alert to
//! known numbers, so the alert logic is checked and not asserted.

use signals::{
	availability, burn_rate, error_budget, multi_window_alert, percentile, summarize, Sample,
};

fn close(a: f64, b: f64) -> bool {
	(a - b).abs() < 1e-9
}

#[test]
fn availability_and_budget() {
	assert!(close(availability(999, 1000), 0.999));
	assert!(close(availability(0, 0), 1.0));
	assert!(close(error_budget(0.99, 1000), 10.0));
}

#[test]
fn the_burn_rate_is_the_bad_fraction_over_the_budget() {
	// 0.4 percent bad against a 1 percent budget is a burn rate of 0.4.
	assert!(close(burn_rate(4, 1000, 0.99), 0.4));
	assert!(close(burn_rate(20, 1000, 0.99), 2.0));
	assert!(close(burn_rate(0, 0, 0.99), 0.0));
}

#[test]
fn percentiles_are_nearest_rank() {
	let values: Vec<f64> = (1..=100).map(|n| n as f64).collect();
	assert!(close(percentile(&values, 50.0), 50.0));
	assert!(close(percentile(&values, 99.0), 99.0));
	assert!(close(percentile(&[], 99.0), 0.0));
}

#[test]
fn summarize_reports_the_golden_signals() {
	let mut samples: Vec<Sample> = (1..=100)
		.map(|i| Sample { latency_ms: i as f64, ok: true })
		.collect();
	samples[0] = Sample { latency_ms: 1.0, ok: false }; // one failure
	let s = summarize(&samples, 10.0, 5.0, 10.0);
	assert!(close(s.traffic_per_s, 10.0));
	assert!(close(s.error_rate, 0.01));
	assert!(close(s.p50, 50.0));
	assert!(close(s.p99, 99.0));
	assert!(close(s.saturation, 0.5));
}

#[test]
fn the_alert_needs_both_windows() {
	assert!(multi_window_alert(2.5, 3.0, 2.0)); // long and short both hot
	assert!(!multi_window_alert(2.5, 1.0, 2.0)); // short window calm: hold off
	assert!(!multi_window_alert(1.0, 3.0, 2.0)); // long window calm: hold off
	assert!(multi_window_alert(2.0, 2.0, 2.0)); // exactly at the threshold
}
