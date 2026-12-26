/**
 * Stable identity for the values in a run of frames.
 *
 * A generator emits a plain number array per frame, so two equal values cannot
 * be told apart, and a view keyed by index cannot see that a swap moved a value
 * rather than redrew it. This layer gives every value an id that follows it
 * across the run: where the pair at two indices is exchanged, the ids move with
 * the values, so the view can slide the two past each other. The generators stay
 * pure and untouched; the ids are derived from the frames they return.
 */
import type { AlgoFrame } from './core';

/**
 * The ids of the values in each frame, aligned to the frame's array, so
 * `ids[f][i]` names the value at index `i` of frame `f`. An id is stable: a value
 * keeps its id wherever it moves, and two values that swap trade ids.
 *
 * The values are matched from one frame to the next by value, taking the
 * earliest slot not yet claimed. That is exact because every frame is a
 * permutation of the same multiset (the generators only reorder and rewrite, they
 * never add or drop a value), so a match for each value always exists and no id
 * is reminted mid-run. The fallback below only fires if that invariant is ever
 * broken, so a frame that does not permute still renders with distinct ids.
 */
export function assignIds(frames: AlgoFrame[]): string[][] {
	if (frames.length === 0) return [];

	let prevValues = frames[0]!.array;
	let prevIds = prevValues.map((_, i) => `v${i}`);
	const out: string[][] = [prevIds];

	for (let f = 1; f < frames.length; f++) {
		const values = frames[f]!.array;
		const taken = new Array<boolean>(prevValues.length).fill(false);
		const ids = new Array<string>(values.length);
		let fresh = 0;
		for (let i = 0; i < values.length; i++) {
			let match = -1;
			for (let k = 0; k < prevValues.length; k++) {
				if (!taken[k] && prevValues[k] === values[i]) {
					match = k;
					break;
				}
			}
			if (match === -1) {
				ids[i] = `fresh-${f}-${fresh++}`;
			} else {
				taken[match] = true;
				ids[i] = prevIds[match]!;
			}
		}
		out.push(ids);
		prevValues = values;
		prevIds = ids;
	}

	return out;
}
