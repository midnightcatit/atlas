use tradeoffs::*;

#[test]
fn cap_choice_names_the_property_given_up() {
	assert_eq!(cap_choice("CA"), 'P');
	assert_eq!(cap_choice("CP"), 'A');
	assert_eq!(cap_choice("AP"), 'C');
	// Order and case do not matter.
	assert_eq!(cap_choice("ac"), 'P');
}

#[test]
fn pacelc_combines_the_two_choices() {
	assert_eq!(pacelc("PA", "EL"), "PA/EL");
	assert_eq!(pacelc("PC", "EC"), "PC/EC");
	assert_eq!(pacelc("pa", "ec"), "PA/EC");
}

#[test]
fn nines_become_minutes_down() {
	// Three nines is about 525.6 minutes a year, five nines about 5.256.
	assert!((downtime_minutes(3.0) - 525.6).abs() < 1e-6);
	assert!((downtime_minutes(5.0) - 5.256).abs() < 1e-6);
	// Five nines is two orders of magnitude better than three.
	assert!(downtime_minutes(3.0) > 90.0 * downtime_minutes(5.0));
}

#[test]
fn durability_nines_bound_lost_writes() {
	// Six nines of durability over a billion writes loses about a thousand.
	assert!((expected_lost_writes(6.0, 1e9) - 1000.0).abs() < 1e-6);
}

#[test]
fn strong_consistency_pays_the_round_trip() {
	assert_eq!(write_latency_ms(1.0, 50.0, true), 51.0);
	assert_eq!(write_latency_ms(1.0, 50.0, false), 1.0);
}
