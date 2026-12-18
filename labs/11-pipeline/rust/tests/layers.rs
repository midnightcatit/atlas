//! Pin the timing of the pipeline and the miss count of the predictor, so a
//! change in the hazard logic or the counter shows up as a changed number.

use pipeline::*;

#[test]
fn independent_instructions_cost_no_stalls() {
	let t = simulate(&independent(), false);
	assert_eq!(t.cycles, 9, "five instructions, no hazards: five plus four");
	assert_eq!(t.retired, 5);
	assert_eq!(t.stalls, 0);
	assert!((t.cpi() - 1.8).abs() < 1e-9);
}

#[test]
fn load_use_stalls_once_with_forwarding() {
	let t = simulate(&dependency_chain(), true);
	assert_eq!(t.stalls, 1, "only the load-use hazard survives forwarding");
	assert_eq!(t.cycles, 10);
	assert!((t.cpi() - 2.0).abs() < 1e-9);
}

#[test]
fn forwarding_beats_no_forwarding() {
	let fwd = simulate(&dependency_chain(), true);
	let none = simulate(&dependency_chain(), false);
	assert_eq!(none.stalls, 8, "each dependent pair waits for write-back");
	assert_eq!(none.cycles, 17);
	assert!(
		fwd.cycles < none.cycles,
		"forwarding must remove cycles: {} vs {}",
		fwd.cycles,
		none.cycles
	);
	assert!(fwd.cpi() < none.cpi());
}

#[test]
fn two_bit_beats_one_bit_on_a_loop_pattern() {
	// Taken, taken, taken, not taken, repeated: a loop-closing branch.
	let outcomes: Vec<bool> = (0..32).map(|i| i % 4 != 3).collect();
	assert_eq!(two_bit_misses(&outcomes), 9, "two-bit hysteresis");
	assert_eq!(one_bit_misses(&outcomes), 16, "one-bit flips every time");
	assert!(two_bit_misses(&outcomes) < one_bit_misses(&outcomes));
}

#[test]
fn a_perfect_predictor_costs_no_cycles() {
	let base = simulate(&independent(), true);
	let perfect = cpi_with_branches(&base, 0, 2);
	assert!((perfect - base.cpi()).abs() < 1e-9);
	let real = cpi_with_branches(&base, two_bit_misses(&(0..32).map(|i| i % 4 != 3).collect::<Vec<_>>()), 2);
	assert!(real > perfect, "a real predictor costs more than a perfect one");
}
