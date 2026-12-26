import { describe, expect, it } from 'vitest';
import { binarySearch, exponentialSearch, interpolationSearch, lowerBound, rotatedSearch, upperBound } from './search';
import type { AlgoFrame } from './core';

/** A reference lower bound: the first index with a value >= target. */
const refLower = (a: number[], target: number): number => {
	let i = 0;
	while (i < a.length && a[i]! < target) i += 1;
	return i;
};

/** A reference upper bound: the first index with a value > target. */
const refUpper = (a: number[], target: number): number => {
	let i = 0;
	while (i < a.length && a[i]! <= target) i += 1;
	return i;
};

const sortedSets: number[][] = [
	[],
	[3],
	[1, 3, 5],
	[1, 2, 2, 2, 3, 4, 5],
	[2, 5, 8, 12, 16, 23, 38, 56, 72, 91],
	[1, 2, 3, 100, 200, 300, 1000],
];

describe('binary search', () => {
	it('finds a target in the middle of an even array', () => {
		const frames = binarySearch([1, 3, 5, 7, 9, 11], 7);
		expect(frames.at(-1)!.result).toBe(3);
	});

	it('reports a missing target', () => {
		const frames = binarySearch([1, 3, 5], 4);
		expect(frames.at(-1)!.result).toBe(-1);
	});

	it('lands on a matching index for every distinct value and a miss', () => {
		for (const a of sortedSets) {
			// Duplicates allow any matching index, so check the value, not the first.
			for (const target of new Set(a)) {
				const r = binarySearch(a, target).at(-1)!.result!;
				expect(a[r]).toBe(target);
			}
			expect(binarySearch(a, -1).at(-1)!.result).toBe(-1);
		}
	});

	it('never increases its window size', () => {
		const frames = binarySearch([2, 5, 8, 12, 16, 23, 38, 56, 72, 91], 23);
		for (let i = 1; i < frames.length; i++) {
			const prev = frames[i - 1]!.window;
			const now = frames[i]!.window;
			if (prev && now) expect(now[1] - now[0]).toBeLessThanOrEqual(prev[1] - prev[0]);
		}
	});
});

describe('the bounds', () => {
	it('lower bound is the first equal value, upper bound is one past the last', () => {
		expect(lowerBound([1, 2, 2, 2, 3, 4, 5], 2).at(-1)!.result).toBe(1);
		expect(upperBound([1, 2, 2, 2, 3, 4, 5], 2).at(-1)!.result).toBe(4);
	});

	it('matches a reference bound across many arrays and targets', () => {
		for (const a of sortedSets) {
			for (let target = -1; target <= 6; target++) {
				expect(lowerBound(a, target).at(-1)!.result).toBe(refLower(a, target));
				expect(upperBound(a, target).at(-1)!.result).toBe(refUpper(a, target));
			}
		}
	});

	it('bounds an empty array at zero', () => {
		expect(lowerBound([], 5).at(-1)!.result).toBe(0);
		expect(upperBound([], 5).at(-1)!.result).toBe(0);
	});
});

describe('search on a rotated array', () => {
	it('finds a value on each side of the rotation', () => {
		expect(rotatedSearch([4, 5, 6, 7, 0, 1, 2], 0).at(-1)!.result).toBe(4);
		expect(rotatedSearch([4, 5, 6, 7, 0, 1, 2], 6).at(-1)!.result).toBe(2);
	});

	it('reports a value that is not there', () => {
		expect(rotatedSearch([4, 5, 6, 7, 0, 1, 2], 3).at(-1)!.result).toBe(-1);
	});

	it('agrees with the index for every rotation of a sorted array', () => {
		const base = [0, 1, 2, 3, 4, 5, 6];
		for (let r = 0; r < base.length; r++) {
			const rotated = [...base.slice(r), ...base.slice(0, r)];
			for (const target of base) expect(rotatedSearch(rotated, target).at(-1)!.result).toBe(rotated.indexOf(target));
			expect(rotatedSearch(rotated, 9).at(-1)!.result).toBe(-1);
		}
	});
});

describe('interpolation search', () => {
	it('finds a target in an evenly spread array', () => {
		expect(interpolationSearch([10, 20, 30, 40, 50, 60, 70, 80], 50).at(-1)!.result).toBe(4);
	});

	it('still finds a target in a lumpy but sorted array', () => {
		const a = [1, 2, 3, 100, 200, 300, 1000];
		for (const target of a) expect(interpolationSearch(a, target).at(-1)!.result).toBe(a.indexOf(target));
		expect(interpolationSearch(a, 150).at(-1)!.result).toBe(-1);
	});

	it('reports a target outside the range', () => {
		expect(interpolationSearch([10, 20, 30], 5).at(-1)!.result).toBe(-1);
		expect(interpolationSearch([10, 20, 30], 35).at(-1)!.result).toBe(-1);
	});
});

describe('exponential search', () => {
	it('finds a target after doubling the reach', () => {
		expect(exponentialSearch([1, 2, 4, 8, 16, 32, 64, 128, 256], 32).at(-1)!.result).toBe(5);
	});

	it('finds the first element without doubling', () => {
		expect(exponentialSearch([1, 2, 4, 8], 1).at(-1)!.result).toBe(0);
	});

	it('agrees with the index across many arrays and misses', () => {
		for (const a of sortedSets) {
			// Duplicates allow any matching index, so check the value, not the first.
			for (const target of new Set(a)) {
				const r = exponentialSearch(a, target).at(-1)!.result!;
				expect(a[r]).toBe(target);
			}
			expect(exponentialSearch(a, 9999).at(-1)!.result).toBe(-1);
			expect(exponentialSearch(a, -5).at(-1)!.result).toBe(-1);
		}
	});
});

describe('every search frame', () => {
	const searches: [string, (a: number[], t: number) => AlgoFrame[]][] = [
		['binary', binarySearch],
		['lower', lowerBound],
		['upper', upperBound],
		['rotated', rotatedSearch],
		['interpolation', interpolationSearch],
		['exponential', exponentialSearch],
	];

	for (const [name, run] of searches) {
		it(`${name} leaves the array untouched and keeps counters monotonic`, () => {
			const a = [1, 2, 2, 4, 8, 16, 32, 64];
			const frames = run(a, 8);
			expect(frames.length).toBeGreaterThan(0);
			for (const f of frames) {
				expect(f.array).toEqual(a);
				expect(f.result === null || typeof f.result === 'number').toBe(true);
			}
			for (let i = 1; i < frames.length; i++) {
				expect(frames[i]!.comparisons).toBeGreaterThanOrEqual(frames[i - 1]!.comparisons);
			}
			expect(run(a, 8)).toEqual(run(a, 8));
		});
	}
});
