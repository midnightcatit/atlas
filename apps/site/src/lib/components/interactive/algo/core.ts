/**
 * The frame model shared by every sorting and searching stepper.
 *
 * A generator is a pure function from an input to an ordered list of frames, and
 * each frame carries the row to draw, the indices to highlight, and the running
 * counters. Nothing here touches the DOM, so a generator is cheap to unit test,
 * and the animation a reader sees is only a rendering of the frames it returns.
 * This is the same shape as the waveform and boolean geometry: the picture is a
 * view of a tested pure function, not the source of truth.
 */

/** One bucket in an auxiliary row: a labelled slot holding zero or more values. */
export interface AlgoBucket {
	label: string;
	items: number[];
	active?: boolean;
}

/** An auxiliary row under the primary array: a set of labelled buckets. */
export interface AlgoRow {
	label: string;
	buckets: AlgoBucket[];
}

/** One frame of a run: the state to draw, what to light up, and the counters. */
export interface AlgoFrame {
	title: string;
	detail: string;
	/** The primary row of values after this frame's move. */
	array: number[];
	/** Indices being compared or probed now (drawn in the signal colour). */
	active: number[];
	/** Indices being swapped or written now (drawn in the copper colour). */
	write: number[];
	/** Indices locked into place, the invariant such as a sorted prefix. */
	locked: number[];
	/** The pivot index of a partition, if any (drawn in the state colour). */
	pivot: number | null;
	/** The live search window [lo, hi] inclusive, or null when there is none. */
	window: [number, number] | null;
	/** Auxiliary rows: merge buffers, count tables, digit and value buckets. */
	aux: AlgoRow[];
	/** Comparisons made so far, cumulative across the run. */
	comparisons: number;
	/** Swaps (or, for a distribution sort, element writes) so far, cumulative. */
	swaps: number;
	/** A settled result: an index, -1 for not present, or null while running. */
	result: number | null;
}

/** The counters threaded through a generator. */
export interface Counter {
	comparisons: number;
	swaps: number;
}

/** A frame before the counters are stamped and the arrays are copied. */
export interface FrameSpec {
	title: string;
	detail: string;
	array: number[];
	active?: number[];
	write?: number[];
	locked?: number[];
	pivot?: number | null;
	window?: [number, number] | null;
	aux?: AlgoRow[];
	result?: number | null;
}

/** The static configuration of one stepper: its input, labels, and generator. */
export interface AlgoPreset {
	kind: 'sort' | 'search';
	slug: string;
	title: string;
	lede: string;
	caption: string;
	/** A short note naming the invariant the highlighted region stands for. */
	invariant: string;
	/** Label for the second counter: "swaps" for exchange sorts, "writes" else. */
	moveLabel: string;
	input: number[];
	target: number;
	run: (input: number[], target: number) => AlgoFrame[];
}

/** Deep-copy a spec and stamp it with the running counters, so frames hold no
 *  shared mutable state and a reader can never mutate another frame's arrays. */
export function frame(spec: FrameSpec, c: Counter): AlgoFrame {
	return {
		title: spec.title,
		detail: spec.detail,
		array: [...spec.array],
		active: [...(spec.active ?? [])],
		write: [...(spec.write ?? [])],
		locked: [...(spec.locked ?? [])],
		pivot: spec.pivot ?? null,
		window: spec.window ?? null,
		aux: (spec.aux ?? []).map((row) => ({
			label: row.label,
			buckets: row.buckets.map((b) => ({ label: b.label, items: [...b.items], active: b.active })),
		})),
		comparisons: c.comparisons,
		swaps: c.swaps,
		result: spec.result ?? null,
	};
}

/** Every index from 0 to n-1, the "all in place" highlight for a finished sort. */
export function allIndices(n: number): number[] {
	return Array.from({ length: n }, (_, i) => i);
}
