//! Each layer checked against the one below it, and the minimiser checked against
//! the truth table for every three-input function.

use bitlogic::*;

#[test]
fn decoder_is_one_hot() {
	for addr in 0..8u32 {
		let out = decoder(addr, 3);
		assert_eq!(out.count_ones(), 1);
		assert_eq!(out, 1 << addr);
	}
}

#[test]
fn mux_selects_the_addressed_input() {
	let inputs = [true, false, true, true];
	for sel in 0..4u32 {
		assert_eq!(mux(sel, &inputs), inputs[sel as usize]);
	}
}

#[test]
fn a_lookup_table_is_a_mux_over_its_own_contents() {
	let table = 0b1011_0110u32;
	for input in 0..8u32 {
		assert_eq!(lut(table, input), (table >> input) & 1 == 1);
	}
}

#[test]
fn gates_and_a_lookup_agree_on_the_same_function() {
	let table = 0b1001_0110u32; // three-input parity
	let as_gates: Vec<Implicant> = minterms_of(table, 3)
		.into_iter()
		.map(|m| Implicant { value: m, dc: 0 })
		.collect();
	for row in 0..8u32 {
		assert_eq!(evaluate(&as_gates, row), lut(table, row), "row {row}");
	}
}

#[test]
fn minimize_matches_the_truth_table_for_every_three_input_function() {
	for table in 0u32..(1 << 8) {
		let terms = minimize(&minterms_of(table, 3), 3, &[]);
		for row in 0..8u32 {
			assert_eq!(
				evaluate(&terms, row),
				(table >> row) & 1 == 1,
				"table {table:b}, row {row}"
			);
		}
	}
}

#[test]
fn minimize_reduces_a_sum_to_single_literals() {
	// A + B is two single-literal products.
	let terms = minimize(&[1, 2, 3], 2, &[]);
	assert_eq!(terms.len(), 2);
	assert!(terms.iter().all(|t| t.dc.count_ones() == 1));
}

#[test]
fn dont_cares_never_cover_a_false_row() {
	// True only at row 3 of two inputs, with row 2 free to be anything.
	let terms = minimize(&[3], 2, &[2]);
	assert!(evaluate(&terms, 3));
	assert!(!evaluate(&terms, 1));
	assert!(!evaluate(&terms, 0));
	assert_eq!(terms.len(), 1);
}
