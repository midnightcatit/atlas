//! Lab 01: boolean algebra and combinational logic.
//!
//! A truth table is the complete specification of a combinational circuit. This
//! crate turns one into gates (a sum of products), into a lookup table wired to a
//! mux, and into a minimised sum of products via Quine-McCluskey. Every layer is
//! defined on the one below it so the tests can pin them together.

use std::collections::BTreeSet;

/// A cube of the function: `dc` marks the free positions, `value` is the fixed
/// pattern with 0 in those spots.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Implicant {
	pub value: u32,
	pub dc: u32,
}

/// True when the implicant covers the row.
pub fn covers(imp: Implicant, row: u32) -> bool {
	(row & !imp.dc) == imp.value
}

/// Evaluate a sum of products at a row.
pub fn evaluate(terms: &[Implicant], row: u32) -> bool {
	terms.iter().any(|t| covers(*t, row))
}

/// A one-hot decoder: address `addr` selects line `addr` of `2^n`.
pub fn decoder(addr: u32, n: u32) -> u32 {
	1u32 << (addr & ((1 << n) - 1))
}

/// A `2^n` to 1 multiplexer: forwards the input the select lines address.
pub fn mux(sel: u32, inputs: &[bool]) -> bool {
	inputs[sel as usize]
}

/// A lookup table is a mux over its own contents: bit `input` of `table`.
pub fn lut(table: u32, input: u32) -> bool {
	(table >> input) & 1 == 1
}

/// The true rows of a truth table, as minterms.
pub fn minterms_of(table: u32, n: u32) -> Vec<u32> {
	(0..(1 << n)).filter(|r| (table >> r) & 1 == 1).collect()
}

/// Quine-McCluskey prime implicants for the given minterms and don't-cares.
pub fn prime_implicants(minterms: &[u32], dont_cares: &[u32]) -> Vec<Implicant> {
	let mut current: Vec<Implicant> = minterms
		.iter()
		.chain(dont_cares.iter())
		.copied()
		.collect::<BTreeSet<_>>()
		.into_iter()
		.map(|m| Implicant { value: m, dc: 0 })
		.collect();
	let mut primes: Vec<Implicant> = Vec::new();

	while !current.is_empty() {
		let mut next: Vec<Implicant> = Vec::new();
		let mut combined = vec![false; current.len()];
		for i in 0..current.len() {
			for j in (i + 1)..current.len() {
				let a = current[i];
				let b = current[j];
				if a.dc != b.dc {
					continue;
				}
				let diff = a.value ^ b.value;
				if diff == 0 || (diff & (diff - 1)) != 0 || (diff & a.dc) != 0 {
					continue;
				}
				let merged = Implicant {
					value: a.value & !diff,
					dc: a.dc | diff,
				};
				if !next.contains(&merged) {
					next.push(merged);
				}
				combined[i] = true;
				combined[j] = true;
			}
		}
		for (i, imp) in current.iter().enumerate() {
			if !combined[i] && !primes.contains(imp) {
				primes.push(*imp);
			}
		}
		current = next;
	}

	primes
}

/// A minimised sum of products: prime implicants that cover every true row.
pub fn minimize(minterms: &[u32], _n: u32, dont_cares: &[u32]) -> Vec<Implicant> {
	let wanted: Vec<u32> = {
		let mut v = minterms.to_vec();
		v.sort_unstable();
		v.dedup();
		v
	};
	let primes = prime_implicants(&wanted, dont_cares);
	let rows: Vec<(Implicant, Vec<u32>)> = primes
		.iter()
		.map(|p| (*p, wanted.iter().copied().filter(|&m| covers(*p, m)).collect()))
		.filter(|(_, c): &(Implicant, Vec<u32>)| !c.is_empty())
		.collect();

	let mut chosen: Vec<Implicant> = Vec::new();
	let mut uncovered: Vec<u32> = wanted.clone();

	// Essential prime implicants: a row this implicant is the only one to cover.
	for (imp, c) in &rows {
		let essential = c
			.iter()
			.any(|m| rows.iter().filter(|(_, rc)| rc.contains(m)).count() == 1);
		if essential {
			chosen.push(*imp);
			uncovered.retain(|m| !c.contains(m));
		}
	}

	// Greedy cover of whatever is left.
	let mut remaining: Vec<usize> = (0..rows.len()).filter(|&i| !chosen.contains(&rows[i].0)).collect();
	while !uncovered.is_empty() {
		let mut best: Option<usize> = None;
		let mut best_gain = 0;
		for &i in &remaining {
			let gain = rows[i].1.iter().filter(|m| uncovered.contains(m)).count();
			if gain > best_gain {
				best_gain = gain;
				best = Some(i);
			}
		}
		match best {
			Some(i) => {
				chosen.push(rows[i].0);
				uncovered.retain(|m| !rows[i].1.contains(m));
				remaining.retain(|&j| j != i);
			}
			None => break,
		}
	}

	chosen.sort_by_key(|i| (i.value, i.dc));
	chosen.dedup();
	chosen
}
