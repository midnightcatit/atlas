//! Pin the propagation arithmetic, the round trip to its terms, the handover to a
//! plausible range, and the shorter slot to a lower round trip.

use cellular::{interruption_us, propagation_us, round_trip_us, Budget, Handover};

fn close(a: f64, b: f64, tol: f64) -> bool {
	(a - b).abs() <= tol
}

#[test]
fn propagation_is_the_speed_of_light() {
	assert!(close(propagation_us(1.0), 3.3356, 1e-6));
	assert!(close(propagation_us(0.0), 0.0, 1e-9));
	// Three hundred kilometres is about one millisecond.
	assert!(close(propagation_us(300.0), 1000.68, 1e-3));
}

#[test]
fn the_round_trip_is_the_sum_of_its_terms() {
	let lte = Budget::lte();
	let expected = 2.0 * 3.3356 + 1_500.0 + 2_000.0 + 8_000.0 + 5_000.0 + 6_000.0;
	assert!(close(round_trip_us(&lte, 1.0), expected, 1e-6));
}

#[test]
fn an_lte_round_trip_lands_in_a_plausible_range() {
	let ms = round_trip_us(&Budget::lte(), 1.0) / 1000.0;
	assert!(ms > 20.0 && ms < 40.0, "lte {ms} ms");
}

#[test]
fn a_shorter_slot_lowers_the_round_trip() {
	let lte = round_trip_us(&Budget::lte(), 1.0);
	let nr = round_trip_us(&Budget::nr(), 1.0);
	assert!(nr < lte, "nr {nr}, lte {lte}");
}

#[test]
fn distance_barely_moves_the_round_trip_over_a_cell() {
	let near = round_trip_us(&Budget::lte(), 0.1);
	let far = round_trip_us(&Budget::lte(), 10.0);
	// Ten kilometres adds about sixty-seven microseconds, a rounding error.
	assert!(far - near < 100.0, "delta {}", far - near);
}

#[test]
fn the_handover_interruption_is_the_sum_and_in_range() {
	let handover = Handover {
		measure_us: 10_000,
		signalling_us: 15_000,
		reconfig_us: 5_000,
		rach_us: 10_000,
	};
	let us = interruption_us(&handover);
	assert_eq!(us, 40_000);
	assert!(us >= 20_000 && us <= 60_000, "interruption {us} us");
}
