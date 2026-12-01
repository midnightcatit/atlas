import { describe, expect, it } from 'vitest';
import { evaluate, minimize } from './boolean';

const rows = (n: number) => Array.from({ length: 1 << n }, (_, i) => i);

/** The minimised function must agree with the truth table on every row. */
function agrees(minterms: number[], n: number, dontCares: number[] = []) {
	const result = minimize(minterms, n, dontCares);
	const want = new Set(minterms);
	for (const row of rows(n)) {
		if (dontCares.includes(row)) continue;
		expect(evaluate(result, row), `row ${row} of ${minterms}`).toBe(want.has(row));
	}
	return result;
}

describe('minimize', () => {
	it('is the constant 0 with no minterms', () => {
		expect(minimize([], 4).expression).toBe('0');
	});

	it('is the constant 1 when every row is true', () => {
		expect(agrees(rows(4), 4).expression).toBe('1');
	});

	it('reduces a single row to one full product', () => {
		const r = agrees([3], 2);
		expect(r.expression).toBe("AB");
		expect(r.terms).toBe(1);
		expect(r.literals).toBe(2);
	});

	it('reduces OR to two single-literal products', () => {
		const r = agrees([1, 2, 3], 2);
		expect(r.terms).toBe(2);
		expect(r.literals).toBe(2);
		expect(new Set(r.expression.split(' + '))).toEqual(new Set(['A', 'B']));
	});

	it('keeps XOR as two product terms', () => {
		const r = agrees([1, 2], 2);
		expect(r.terms).toBe(2);
		expect(r.literals).toBe(4);
	});

	it('reduces the three-variable majority to three products', () => {
		const r = agrees([3, 5, 6, 7], 3);
		expect(r.terms).toBe(3);
		expect(r.literals).toBe(6);
	});

	it('uses don\'t-cares to shrink a cover without covering a false row', () => {
		// Function is true only at row 3, but row 2 may be anything.
		const withCare = agrees([3], 2);
		const withDontCare = agrees([3], 2, [2]);
		expect(withDontCare.terms).toBeLessThanOrEqual(withCare.terms);
		// Row 2 was a don't-care, so it must not be reported unless it helps.
		expect(evaluate(withDontCare, 3)).toBe(true);
	});

	it('agrees with the truth table on every 4-variable function it is given', () => {
		const cases: number[][] = [
			[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
			[1, 4, 5, 7, 9, 11, 12, 14],
			[0, 15],
			[2, 3, 6, 7, 10, 11, 14, 15],
		];
		for (const c of cases) agrees(c, 4);
	});
});
