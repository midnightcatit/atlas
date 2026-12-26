import { describe, expect, it } from 'vitest';
import { assignIds } from './identity';
import {
	bubbleSort,
	heapSort,
	insertionSort,
	mergeSort,
	quickSort,
	radixSort,
	selectionSort,
	shellSort,
} from './sort';
import { binarySearch } from './search';

const sorted = (xs: string[]): string[] => [...xs].sort();

describe('assignIds', () => {
	it('mints one distinct id per value in the first frame', () => {
		const ids = assignIds(bubbleSort([5, 1, 4, 2, 8]));
		expect(ids[0]).toHaveLength(5);
		expect(new Set(ids[0]).size).toBe(5);
	});

	it('aligns one id to every value in every frame', () => {
		const frames = bubbleSort([5, 1, 4, 2, 8]);
		const ids = assignIds(frames);
		expect(ids.length).toBe(frames.length);
		for (let f = 0; f < frames.length; f++) {
			expect(ids[f]).toHaveLength(frames[f]!.array.length);
			expect(new Set(ids[f]).size).toBe(frames[f]!.array.length);
		}
	});

	it('keeps the id set stable across a run, so no value is reminted', () => {
		const frames = bubbleSort([3, 1, 2]);
		const ids = assignIds(frames);
		const first = sorted(ids[0]!);
		for (const row of ids) expect(sorted(row)).toEqual(first);
	});

	it('exchanges the ids of the two values a swap moves', () => {
		const frames = bubbleSort([2, 1]);
		const ids = assignIds(frames);
		const swap = frames.findIndex((f) => f.write.length === 2);
		expect(frames[swap]!.array).toEqual([1, 2]);
		expect(ids[swap]).toEqual([ids[0]![1], ids[0]![0]]);
	});

	it('leaves the ids untouched across a comparison, so a compare does not move', () => {
		const frames = insertionSort([2, 1]);
		const ids = assignIds(frames);
		for (let f = 1; f < frames.length; f++) {
			const unchanged = frames[f]!.array.every((v, i) => v === frames[f - 1]!.array[i]);
			if (unchanged) expect(ids[f]).toEqual(ids[f - 1]);
		}
	});

	it('follows a value to any position it reaches', () => {
		const frames = bubbleSort([5, 4, 3, 2, 1]);
		const ids = assignIds(frames);
		const first = frames[0]!.array.indexOf(1);
		const idOfOne = ids[0]![first]!;
		expect(frames.at(-1)!.array[0]).toBe(1);
		expect(ids.at(-1)![0]).toBe(idOfOne);
	});

	it('holds across every generator, including the bulk-write sorts', () => {
		for (const run of [mergeSort, quickSort, heapSort, selectionSort, shellSort, radixSort]) {
			const frames = run([4, 2, 2, 8, 3, 3, 1]);
			const ids = assignIds(frames);
			const first = sorted(ids[0]!);
			for (const row of ids) expect(sorted(row)).toEqual(first);
		}
	});

	it('keeps the ids of a search array fixed, since a search never reorders', () => {
		const frames = binarySearch([2, 5, 8, 12, 16, 23, 38, 56, 72, 91], 23);
		const ids = assignIds(frames);
		for (const row of ids) expect(row).toEqual(ids[0]);
	});
});
