/**
 * Boolean minimisation for the combinational-logic explorer. Given the rows where
 * a function is true (and optionally the rows we do not care about), it returns a
 * minimised sum-of-products, via Quine-McCluskey for the prime implicants and a
 * greedy cover for the rest. Kept pure and separate from the svg so the algebra
 * can be tested on its own.
 *
 * Variables are named A, B, C, D, most significant first. A row index encodes the
 * inputs in binary, so row 6 with four variables is A=0, B=1, C=1, D=0.
 */

export const VARIABLES = ['A', 'B', 'C', 'D'] as const;
export const MAX_VARIABLES = VARIABLES.length;

/** A cube: `dc` marks the positions that are free, `value` has 0 in those spots. */
export interface Implicant {
	value: number;
	dc: number;
}

export interface Minimized {
	implicants: Implicant[];
	/** The sum-of-products as a string, e.g. "A'B + AB'". "0" when empty. */
	expression: string;
	/** The number of product terms. */
	terms: number;
	/** The total number of literals, a proxy for gate inputs and depth. */
	literals: number;
}

function popcount(x: number): number {
	let count = 0;
	for (let v = x; v; v >>>= 1) count += v & 1;
	return count;
}

function label(imp: Implicant, n: number): string {
	const parts: string[] = [];
	for (let i = 0; i < n; i++) {
		const bit = 1 << (n - 1 - i);
		if (imp.dc & bit) continue;
		const name = VARIABLES[i] ?? `x${i}`;
		parts.push(imp.value & bit ? name : `${name}'`);
	}
	return parts.length ? parts.join('') : '1';
}

/** True when the implicant covers the given row. */
export function covers(imp: Implicant, row: number): boolean {
	return (row & ~imp.dc) === imp.value;
}

/** The prime implicants of the function defined by `minterms` and `dontCares`. */
export function primeImplicants(minterms: number[], dontCares: number[]): Implicant[] {
	let current: Implicant[] = [...new Set([...minterms, ...dontCares])].map((m) => ({
		value: m,
		dc: 0,
	}));
	const primes: Implicant[] = [];
	const seen = new Set<string>();

	while (current.length > 0) {
		const next: Implicant[] = [];
		const nextSeen = new Set<string>();
		const combined = new Set<number>();

		for (let i = 0; i < current.length; i++) {
			for (let j = i + 1; j < current.length; j++) {
				const a = current[i]!;
				const b = current[j]!;
				if (a.dc !== b.dc) continue;
				const diff = a.value ^ b.value;
				// Exactly one differing bit, and it must not already be free.
				if (diff === 0 || (diff & (diff - 1)) !== 0 || diff & a.dc) continue;
				const merged = { value: a.value & ~diff, dc: a.dc | diff };
				const key = `${merged.value}/${merged.dc}`;
				if (!nextSeen.has(key)) {
					nextSeen.add(key);
					next.push(merged);
				}
				combined.add(i);
				combined.add(j);
			}
		}

		for (let i = 0; i < current.length; i++) {
			if (combined.has(i)) continue;
			const imp = current[i]!;
			const key = `${imp.value}/${imp.dc}`;
			if (!seen.has(key)) {
				seen.add(key);
				primes.push(imp);
			}
		}
		current = next;
	}

	return primes;
}

/** Minimise a function to a sum-of-products, covering every true row. */
export function minimize(minterms: number[], n: number, dontCares: number[] = []): Minimized {
	const wanted = [...new Set(minterms)];
	const primes = primeImplicants(wanted, dontCares);
	const cover = primes
		.map((imp) => ({ imp, covers: wanted.filter((m) => covers(imp, m)) }))
		.filter((row) => row.covers.length > 0);

	const chosen: Implicant[] = [];
	const uncovered = new Set(wanted);

	// Essential prime implicants: a row this implicant is the only one to cover.
	for (const row of cover) {
		const essential = row.covers.some(
			(m) => cover.filter((r) => r.covers.includes(m)).length === 1,
		);
		if (essential) {
			chosen.push(row.imp);
			for (const m of row.covers) uncovered.delete(m);
		}
	}

	// Greedy cover of whatever is left.
	let remaining = cover.filter((r) => !chosen.includes(r.imp));
	while (uncovered.size > 0) {
		let best: (typeof cover)[number] | null = null;
		let bestGain = 0;
		for (const row of remaining) {
			const gain = row.covers.filter((m) => uncovered.has(m)).length;
			if (gain > bestGain) {
				bestGain = gain;
				best = row;
			}
		}
		if (!best) break;
		chosen.push(best.imp);
		for (const m of best.covers) uncovered.delete(m);
		remaining = remaining.filter((r) => r.imp !== best!.imp);
	}

	const implicants = chosen.filter(
		(imp, i) => chosen.findIndex((c) => c.value === imp.value && c.dc === imp.dc) === i,
	);

	const expression = implicants.length
		? implicants.map((imp) => label(imp, n)).join(' + ')
		: '0';
	const literals = implicants.reduce((sum, imp) => sum + (n - popcount(imp.dc)), 0);

	return { implicants, expression, terms: implicants.length, literals };
}

/** Evaluate a minimised function at a row index. */
export function evaluate(result: Minimized, row: number): boolean {
	return result.implicants.some((imp) => covers(imp, row));
}
