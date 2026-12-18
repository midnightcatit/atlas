//! Pin the availability, the budget, the burn rate, the percentile, and the alert to
//! known numbers, so the SLO arithmetic is checked and not asserted.

use slo::{
	allowed_bad, availability, budget_remaining, burn_rate, percentile, should_alert,
	summarize,
};

fn close(a: f64, b: f64) -> bool {
	(a - b).abs() < 1e-9
}

#[test]
fn availability_is_a_fraction() {
	assert!(close(availability(999, 1000), 0.999));
	assert!(close(availability(0, 0), 1.0));
}

#[test]
fn the_error_budget_is_one_minus_the_slo() {
	assert!(close(allowed_bad(1000, 0.99), 10.0));
	assert!(close(budget_remaining(1000, 4, 0.99), 6.0));
	assert!(close(budget_remaining(1000, 12, 0.99), -2.0));
}

#[test]
fn the_burn_rate_is_the_bad_fraction_over_the_budget() {
	// 0.4 percent bad against a 1 percent budget is a burn rate of 0.4.
	assert!(close(burn_rate(4, 1000, 0.99), 0.4));
	assert!(close(burn_rate(20, 1000, 0.99), 2.0));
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
	let latencies: Vec<f64> = (1..=100).map(|n| n as f64).collect();
	let s = summarize(&latencies, 1, 10.0, 5.0, 10.0);
	assert_eq!(s.requests, 100);
	assert!(close(s.traffic_per_s, 10.0));
	assert!(close(s.error_rate, 0.01));
	assert!(close(s.p50, 50.0));
	assert!(close(s.p99, 99.0));
	assert!(close(s.saturation, 0.5));
}

#[test]
fn the_alert_fires_on_a_burn_rate() {
	assert!(should_alert(2.5, 2.0));
	assert!(!should_alert(1.0, 2.0));
	assert!(should_alert(2.0, 2.0));
}
