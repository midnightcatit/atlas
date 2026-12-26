/**
 * The pure step generators for the binary-search family. Each takes a sorted (or
 * once-rotated) array and a target and returns an ordered list of frames. The
 * frame's window is the live range still under consideration, which shrinks by
 * about half each step; the active index is the probe, and the result is the
 * settled index or -1. Nothing here touches the DOM.
 */
import { frame, type AlgoFrame, type Counter } from './core';

const notPresent = (a: number[], target: number, c: Counter, why: string): AlgoFrame =>
	frame({ title: `${target} is not present`, detail: why, array: a, result: -1 }, c);

export function binarySearch(input: number[], target: number): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: `Look for ${target} in a sorted array of ${n} values. Halve the range at each step.`, array: a, window: n ? [0, n - 1] : null }, c),
	];

	let lo = 0;
	let hi = n - 1;
	let found = false;
	while (lo <= hi) {
		const mid = (lo + hi) >> 1;
		c.comparisons += 1;
		const v = a[mid]!;
		if (v === target) {
			frames.push(frame({ title: `Found ${target}`, detail: `${v} at index ${mid} is the target.`, array: a, active: [mid], window: [lo, hi], locked: [mid], result: mid }, c));
			found = true;
			break;
		}
		if (v < target) {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is smaller than ${target}, so the target can only be to the right. The left half is dropped.`, array: a, active: [mid], window: [lo, hi] }, c));
			lo = mid + 1;
		} else {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is larger than ${target}, so the target can only be to the left. The right half is dropped.`, array: a, active: [mid], window: [lo, hi] }, c));
			hi = mid - 1;
		}
	}
	if (!found) frames.push(notPresent(a, target, c, 'The range closed without meeting the target, so it is not in the array.'));
	return frames;
}

export function lowerBound(input: number[], target: number): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: `Find the first index whose value is at least ${target}, the lower bound of ${target}. Ties in the array make this a real question.`, array: a, window: n ? [0, n - 1] : [0, 0] }, c),
	];

	let lo = 0;
	let hi = n;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		c.comparisons += 1;
		const v = a[mid]!;
		const win: [number, number] = lo <= hi - 1 ? [lo, hi - 1] : [lo, lo];
		if (v < target) {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is smaller than ${target}, so the boundary lies to the right of index ${mid}.`, array: a, active: [mid], window: win }, c));
			lo = mid + 1;
		} else {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is at least ${target}, so the boundary is at index ${mid} or to its left.`, array: a, active: [mid], window: win }, c));
			hi = mid;
		}
	}
	const at = lo < n ? [lo] : [];
	frames.push(frame({ title: `Lower bound is ${lo}`, detail: lo < n ? `The first value at least ${target} sits at index ${lo} (${a[lo]}).` : `Every value is smaller than ${target}, so the bound is the end of the array, index ${lo}.`, array: a, locked: at, result: lo }, c));
	return frames;
}

export function upperBound(input: number[], target: number): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: `Find the first index whose value is greater than ${target}, the upper bound. It is one past the last ${target}.`, array: a, window: n ? [0, n - 1] : [0, 0] }, c),
	];

	let lo = 0;
	let hi = n;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		c.comparisons += 1;
		const v = a[mid]!;
		const win: [number, number] = lo <= hi - 1 ? [lo, hi - 1] : [lo, lo];
		if (v <= target) {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is at most ${target}, so the boundary lies to the right of index ${mid}.`, array: a, active: [mid], window: win }, c));
			lo = mid + 1;
		} else {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is greater than ${target}, so the boundary is at index ${mid} or to its left.`, array: a, active: [mid], window: win }, c));
			hi = mid;
		}
	}
	const at = lo < n ? [lo] : [];
	frames.push(frame({ title: `Upper bound is ${lo}`, detail: lo < n ? `The first value greater than ${target} sits at index ${lo} (${a[lo]}).` : `No value is greater than ${target}, so the bound is the end of the array, index ${lo}.`, array: a, locked: at, result: lo }, c));
	return frames;
}

export function rotatedSearch(input: number[], target: number): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: `Look for ${target} in an array that was sorted, then rotated. One half around the middle is always still sorted, and that half tells you which way to go.`, array: a, window: n ? [0, n - 1] : null }, c),
	];

	let lo = 0;
	let hi = n - 1;
	let found = false;
	while (lo <= hi) {
		const mid = (lo + hi) >> 1;
		c.comparisons += 1;
		const v = a[mid]!;
		if (v === target) {
			frames.push(frame({ title: `Found ${target}`, detail: `${v} at index ${mid} is the target.`, array: a, active: [mid], window: [lo, hi], locked: [mid], result: mid }, c));
			found = true;
			break;
		}
		const loVal = a[lo]!;
		const hiVal = a[hi]!;
		if (loVal <= v) {
			// The left half is sorted. In a sorted run, a value in [loVal, v) can
			// only sit to the left of mid.
			if (loVal <= target && target < v) {
				frames.push(frame({ title: `Left half is sorted`, detail: `Indices ${lo} to ${mid} rise steadily. ${target} sits between ${loVal} and ${v}, so it is in the left half.`, array: a, active: [mid], window: [lo, hi] }, c));
				hi = mid - 1;
			} else {
				frames.push(frame({ title: `Left half is sorted`, detail: `Indices ${lo} to ${mid} rise steadily, and ${target} is not in that run, so the right half holds it.`, array: a, active: [mid], window: [lo, hi] }, c));
				lo = mid + 1;
			}
		} else {
			// The right half is sorted.
			if (v < target && target <= hiVal) {
				frames.push(frame({ title: `Right half is sorted`, detail: `Indices ${mid} to ${hi} rise steadily. ${target} sits between ${v} and ${hiVal}, so it is in the right half.`, array: a, active: [mid], window: [lo, hi] }, c));
				lo = mid + 1;
			} else {
				frames.push(frame({ title: `Right half is sorted`, detail: `Indices ${mid} to ${hi} rise steadily, and ${target} is not in that run, so the left half holds it.`, array: a, active: [mid], window: [lo, hi] }, c));
				hi = mid - 1;
			}
		}
	}
	if (!found) frames.push(notPresent(a, target, c, 'The range closed without meeting the target, so it is not in the array.'));
	return frames;
}

export function interpolationSearch(input: number[], target: number): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: `Look for ${target} in a sorted array whose values are spread evenly. Guess the position from the values instead of halving.`, array: a, window: n ? [0, n - 1] : null }, c),
	];

	let lo = 0;
	let hi = n - 1;
	let found = false;
	while (lo <= hi && target >= a[lo]! && target <= a[hi]!) {
		const loVal = a[lo]!;
		const hiVal = a[hi]!;
		let mid: number;
		if (hiVal === loVal) {
			mid = lo;
		} else {
			mid = lo + Math.floor(((target - loVal) * (hi - lo)) / (hiVal - loVal));
		}
		mid = Math.max(lo, Math.min(hi, mid));
		c.comparisons += 1;
		const v = a[mid]!;
		if (v === target) {
			frames.push(frame({ title: `Found ${target}`, detail: `${v} at index ${mid} is the target, reached by estimating its position.`, array: a, active: [mid], window: [lo, hi], locked: [mid], result: mid }, c));
			found = true;
			break;
		}
		if (v < target) {
			frames.push(frame({ title: `Probe index ${mid}`, detail: `${target} lies between ${loVal} at index ${lo} and ${hiVal} at index ${hi}, so the position is estimated at ${mid}. ${v} is smaller, so search right.`, array: a, active: [mid], window: [lo, hi] }, c));
			lo = mid + 1;
		} else {
			frames.push(frame({ title: `Probe index ${mid}`, detail: `${target} lies between ${loVal} at index ${lo} and ${hiVal} at index ${hi}, so the position is estimated at ${mid}. ${v} is larger, so search left.`, array: a, active: [mid], window: [lo, hi] }, c));
			hi = mid - 1;
		}
	}
	if (!found) frames.push(notPresent(a, target, c, 'The estimate fell outside the range, so the target is not in the array.'));
	return frames;
}

export function exponentialSearch(input: number[], target: number): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: `Look for ${target} by doubling the index until the value overshoots it, then binary search the small range found. Good when the target is near the front.`, array: a, window: n ? [0, n - 1] : null }, c),
	];
	if (n === 0) {
		frames.push(notPresent(a, target, c, 'The array is empty, so the target is not in it.'));
		return frames;
	}

	c.comparisons += 1;
	if (a[0] === target) {
		frames.push(frame({ title: `Found ${target}`, detail: `${a[0]} at index 0 is the target.`, array: a, active: [0], locked: [0], result: 0 }, c));
		return frames;
	}

	let bound = 1;
	while (bound < n && a[bound]! < target) {
		c.comparisons += 1;
		frames.push(frame({ title: `Probe index ${bound}`, detail: `${a[bound]} at index ${bound} is still smaller than ${target}, so double the reach to ${bound * 2}.`, array: a, active: [bound], window: [0, Math.min(bound, n - 1)] }, c));
		bound *= 2;
	}

	const lo = bound >> 1;
	const hi = Math.min(bound, n - 1);
	let left = lo;
	let right = hi;
	let found = false;
	while (left <= right) {
		const mid = (left + right) >> 1;
		c.comparisons += 1;
		const v = a[mid]!;
		if (v === target) {
			frames.push(frame({ title: `Found ${target}`, detail: `${v} at index ${mid} is the target, inside the range ${lo} to ${hi}.`, array: a, active: [mid], window: [lo, hi], locked: [mid], result: mid }, c));
			found = true;
			break;
		}
		if (v < target) {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is smaller, so the target is to the right within the range ${lo} to ${hi}.`, array: a, active: [mid], window: [lo, hi] }, c));
			left = mid + 1;
		} else {
			frames.push(frame({ title: `Compare ${v} and ${target}`, detail: `${v} is larger, so the target is to the left within the range ${lo} to ${hi}.`, array: a, active: [mid], window: [lo, hi] }, c));
			right = mid - 1;
		}
	}
	if (!found) frames.push(notPresent(a, target, c, `The small range ${lo} to ${hi} closed without meeting the target, so it is not in the array.`));
	return frames;
}
