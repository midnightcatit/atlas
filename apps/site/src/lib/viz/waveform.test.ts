import { describe, expect, it } from 'vitest';
import { toBits, waveformPath } from './waveform';

describe('toBits', () => {
	it('is all zeros for zero', () => {
		expect(toBits(0, 8)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
	});

	it('is all ones for all ones', () => {
		expect(toBits(255, 8)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
	});

	it('puts the most significant bit first', () => {
		expect(toBits(6, 8)).toEqual([0, 0, 0, 0, 0, 1, 1, 0]);
	});

	it('keeps the requested width', () => {
		expect(toBits(1, 4)).toEqual([0, 0, 0, 1]);
	});
});

describe('waveformPath', () => {
	it('starts at the first value level', () => {
		expect(waveformPath([0], { cell: 10, high: 0, low: 10 })).toBe('M 0 10 L 10 10');
	});

	it('is a flat line when the value never changes', () => {
		expect(waveformPath([1, 1, 1], { cell: 10, high: 0, low: 10 })).toBe('M 0 0 L 10 0 L 20 0 L 30 0');
	});

	it('draws two segments per transition, plus a closing segment', () => {
		// Three transitions, each a flat run into a slope, then the final run to
		// the end of the last cell.
		const path = waveformPath([0, 1, 0, 1], { cell: 10, high: 0, low: 10, edge: 2 });
		expect(path.match(/L/g)?.length).toBe(7);
	});

	it('returns an empty path for no bits', () => {
		expect(waveformPath([], { cell: 10, high: 0, low: 10 })).toBe('');
	});
});
