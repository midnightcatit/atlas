import { describe, expect, it } from 'vitest';
import {
	bubbleSort,
	bucketSort,
	countingSort,
	heapSort,
	insertionSort,
	mergeSort,
	quickSort,
	radixSort,
	selectionSort,
	shellSort,
} from './sort';
import type { AlgoFrame } from './core';

const asc = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

/** Every value of the frame's array, sorted, for a multiset comparison. */
const bag = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

const generators: [string, (input: number[]) => AlgoFrame[]][] = [
	['bubble', bubbleSort],
	['insertion', insertionSort],
	['selection', selectionSort],
	['shell', shellSort],
	['merge', mergeSort],
	['quick', quickSort],
	['heap', heapSort],
	['counting', countingSort],
	['radix', radixSort],
	['bucket', bucketSort],
];

// A spread of shapes: empty, single, already sorted, reversed, duplicates, odd
// length, and a plain mixed case. Radix and bucket take non-negative values.
const inputs: number[][] = [
	[],
	[7],
	[1, 2, 3, 4, 5],
	[5, 4, 3, 2, 1],
	[3, 3, 2, 1, 2],
	[5, 1, 4, 2, 8],
	[4, 2, 7, 1, 9, 3],
	[170, 45, 75, 90, 802, 24, 2, 66],
];

describe('every sorting generator', () => {
	for (const [name, run] of generators) {
		for (const input of inputs) {
			it(`${name} sorts ${JSON.stringify(input)} and keeps the values`, () => {
				const frames = run(input);
				expect(frames.length).toBeGreaterThan(0);
				expect(frames.at(-1)!.array).toEqual(asc(input));
				// The primary row is always a permutation of the input, so the only
				// change across a run is the order, never the multiset of values.
				for (const f of frames) expect(bag(f.array)).toEqual(bag(input));
			});
		}

		it(`${name} never decreases its counters`, () => {
			const frames = run([5, 1, 4, 2, 8, 3, 7, 6]);
			for (let i = 1; i < frames.length; i++) {
				expect(frames[i]!.comparisons).toBeGreaterThanOrEqual(frames[i - 1]!.comparisons);
				expect(frames[i]!.swaps).toBeGreaterThanOrEqual(frames[i - 1]!.swaps);
			}
			expect(frames.at(-1)!.comparisons + frames.at(-1)!.swaps).toBeGreaterThan(0);
		});

		it(`${name} is pure and stable across calls`, () => {
			const input = [3, 1, 2, 5, 4];
			expect(run(input)).toEqual(run(input));
			expect(input).toEqual([3, 1, 2, 5, 4]);
		});
	}
});

describe('counters match the classic counts', () => {
	it('selection sort on 3,1,2 makes 3 comparisons and 2 swaps', () => {
		const last = selectionSort([3, 1, 2]).at(-1)!;
		expect(last.array).toEqual([1, 2, 3]);
		expect(last.comparisons).toBe(3);
		expect(last.swaps).toBe(2);
	});

	it('bubble sort on 3,2,1 makes 3 comparisons and 3 swaps', () => {
		const last = bubbleSort([3, 2, 1]).at(-1)!;
		expect(last.comparisons).toBe(3);
		expect(last.swaps).toBe(3);
	});

	it('insertion sort on 2,1 makes one comparison and one move', () => {
		const last = insertionSort([2, 1]).at(-1)!;
		expect(last.comparisons).toBe(1);
		expect(last.swaps).toBe(1);
	});

	it('holds the sorted prefix as the invariant of insertion sort', () => {
		const frames = insertionSort([3, 1, 2]);
		// The last frame locks every index.
		expect(frames.at(-1)!.locked).toEqual([0, 1, 2]);
		// And a locked index is never unlocked.
		for (let i = 1; i < frames.length; i++) {
			for (const idx of frames[i - 1]!.locked) expect(frames[i]!.locked).toContain(idx);
		}
	});
});

describe('the distribution sorts', () => {
	it('counting sort handles a value range that starts below zero', () => {
		const frames = countingSort([-1, 2, 0, -1, 3]);
		expect(frames.at(-1)!.array).toEqual([-1, -1, 0, 2, 3]);
	});

	it('bucket sort produces a sorted row for values in a small range', () => {
		const frames = bucketSort([0.42, 0.32, 0.23, 0.52, 0.37, 0.47, 0.51]);
		expect(frames.at(-1)!.array).toEqual([0.23, 0.32, 0.37, 0.42, 0.47, 0.51, 0.52]);
	});
});
