//! Pin a noiseless fix to the true position, a biased clock to the right offset, a
//! noisy fix to a tolerance, and the four-satellite minimum.

use gnss::{pseudoranges, solve, Sat};

/// Five satellites spread over the sky, all far away, so the geometry is well
/// conditioned. Distances are in metres from the Earth centre.
fn satellites() -> Vec<Sat> {
	vec![
		[20_200_000.0, 0.0, 0.0],
		[0.0, 20_200_000.0, 0.0],
		[0.0, 0.0, 20_200_000.0],
		[-20_200_000.0, 0.0, 0.0],
		[0.0, -20_200_000.0, 0.0],
	]
}

#[test]
fn a_noiseless_fix_recovers_the_true_position() {
	let sats = satellites();
	let truth = [6_378_000.0, 1_200_000.0, 400_000.0, 250.0];
	let measured = pseudoranges(truth, &sats);
	let fix = solve(&measured, &sats, [0.0; 4]).unwrap();
	for i in 0..3 {
		assert!((fix[i] - truth[i]).abs() < 1e-3, "axis {i}: {} vs {}", fix[i], truth[i]);
	}
}

#[test]
fn the_clock_bias_falls_out_with_the_position() {
	let sats = satellites();
	let truth = [6_378_000.0, 1_200_000.0, 400_000.0, 250.0];
	let measured = pseudoranges(truth, &sats);
	let fix = solve(&measured, &sats, [0.0; 4]).unwrap();
	assert!((fix[3] - 250.0).abs() < 1e-3, "bias {}", fix[3]);
}

#[test]
fn a_small_range_error_moves_the_fix_only_a_little() {
	let sats = satellites();
	let truth = [6_378_000.0, 1_200_000.0, 400_000.0, 250.0];
	let offsets = [1.0, -0.6, 0.8, -0.9, 0.4];
	let measured: Vec<f64> = pseudoranges(truth, &sats)
		.iter()
		.zip(offsets.iter())
		.map(|(r, o)| r + o)
		.collect();
	let fix = solve(&measured, &sats, [0.0; 4]).unwrap();
	let position_error =
		((fix[0] - truth[0]).powi(2) + (fix[1] - truth[1]).powi(2) + (fix[2] - truth[2]).powi(2))
			.sqrt();
	assert!(position_error < 10.0, "position error {position_error} m");
}

#[test]
fn four_satellites_is_the_minimum_and_fewer_is_rejected() {
	let sats = satellites();
	let three: Vec<Sat> = sats.iter().take(3).cloned().collect();
	let measured = pseudoranges([6_378_000.0, 1_200_000.0, 400_000.0, 10.0], &three);
	assert!(solve(&measured, &three, [0.0; 4]).is_err());
	// Four is enough.
	let four: Vec<Sat> = sats.iter().take(4).cloned().collect();
	let measured = pseudoranges([6_378_000.0, 1_200_000.0, 400_000.0, 10.0], &four);
	assert!(solve(&measured, &four, [0.0; 4]).is_ok());
}
