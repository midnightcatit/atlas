//! Pin the availability arithmetic and the light-speed floor to values worked
//! out by hand, so both are checked and not just printed.

use cloud_model::{
	availability_correlated, availability_independent, downtime_minutes_per_year, round_trip_ms,
};

fn close(a: f64, b: f64) -> bool {
	(a - b).abs() < 1e-9
}

#[test]
fn one_zone_is_its_own_availability() {
	assert!(close(availability_independent(0.999, 1), 0.999));
}

#[test]
fn two_independent_zones_square_the_downtime() {
	assert!(close(availability_independent(0.999, 2), 0.999999));
}

#[test]
fn three_99_percent_zones_match_two_nines_of_nine() {
	assert!(close(availability_independent(0.99, 3), 0.999999));
}

#[test]
fn downtime_of_three_nines_is_about_nine_hours() {
	assert!(close(downtime_minutes_per_year(0.999), 525.6));
}

#[test]
fn a_shared_failure_caps_the_benefit_of_redundancy() {
	let independent = availability_independent(0.999, 3);
	let correlated = availability_correlated(0.999, 3, 0.001);
	assert!(correlated < independent);
	assert!(close(correlated, 0.998999999001));
}

#[test]
fn round_trip_is_the_speed_of_light_in_fibre() {
	assert!(close(round_trip_ms(3000.0), 30.0));
	assert!(close(round_trip_ms(100.0), 1.0));
}
