//! Pin the RPO, the RTO, the series and parallel availability, and the annual downtime
//! to known numbers, so the reliability arithmetic is checked and not asserted.

use dr::{annual_downtime_minutes, availability_parallel, availability_series, Strategy};

fn close(a: f64, b: f64) -> bool {
	(a - b).abs() < 1e-9
}

fn make(lag: Option<f64>) -> Strategy {
	Strategy::new("s", 60.0, 1.0, 2.0, 3.0, lag)
}

#[test]
fn rpo_is_the_newest_copy() {
	assert!(close(make(None).rpo(), 60.0)); // no replica: the backup is the newest
	assert!(close(make(Some(0.0)).rpo(), 0.0)); // synchronous replica: nothing lost
	assert!(close(make(Some(5.0)).rpo(), 5.0)); // async replica five minutes behind
	assert!(close(make(Some(90.0)).rpo(), 60.0)); // replica behind the backup: backup wins
}

#[test]
fn rto_is_the_sum_of_the_stages() {
	assert!(close(make(None).rto(), 6.0)); // 1 + 2 + 3
}

#[test]
fn series_availability_multiplies() {
	assert!(close(availability_series(&[0.999, 0.999]), 0.998001));
	// Five three-nines in a row are worse than any one of them.
	assert!(availability_series(&[0.999; 5]) < 0.999);
}

#[test]
fn parallel_availability_of_redundant_copies() {
	assert!(close(availability_parallel(&[0.99, 0.99]), 0.9999));
	assert!(close(availability_parallel(&[0.999, 0.999]), 0.999999));
}

#[test]
fn annual_downtime_for_a_target() {
	let minutes = annual_downtime_minutes(0.999);
	assert!((minutes - 525.6).abs() < 0.1); // about 8 h 46 min
}
