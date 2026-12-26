/**
 * The pure step generators for the ten sorting algorithms. Each takes the input
 * and returns an ordered list of frames; none touches the DOM and none mutates
 * its argument. The primary array in every frame is always a permutation of the
 * input, so the invariant the reader watches (a sorted prefix, a shrinking
 * window, a bucket table filling) is the only thing that changes.
 */
import { allIndices, frame, type AlgoFrame, type AlgoRow, type Counter } from './core';

const summary = (c: Counter, moveLabel: string): string =>
	`Done after ${c.comparisons} comparisons and ${c.swaps} ${moveLabel}.`;

/** The inclusive index range [lo, hi], for the write-back highlight. */
const range = (lo: number, hi: number): number[] => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

export function bubbleSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: `The array of ${n} values, unsorted. Each pass walks it and swaps neighbours that are out of order.`, array: a }, c),
	];
	const locked: number[] = [];

	for (let end = n - 1; end > 0; end--) {
		let swapped = false;
		for (let i = 0; i < end; i++) {
			c.comparisons += 1;
			const left = a[i]!;
			const right = a[i + 1]!;
			frames.push(
				frame(
					{
						title: `Compare ${left} and ${right}`,
						detail: left > right ? `${left} is larger, so the pair is out of order and swaps.` : `${left} and ${right} are in order, so the pair stays.`,
						array: a,
						active: [i, i + 1],
						locked: [...locked],
					},
					c,
				),
			);
			if (left > right) {
				a[i] = right;
				a[i + 1] = left;
				c.swaps += 1;
				swapped = true;
				frames.push(
					frame(
						{
							title: `Swap ${left} and ${right}`,
							detail: `${left} moves one slot right, toward where it belongs.`,
							array: a,
							write: [i, i + 1],
							locked: [...locked],
						},
						c,
					),
				);
			}
		}
		locked.push(end);
		if (!swapped) {
			// The pass touched every remaining pair and swapped none, so the
			// array is already sorted and the outer loop can stop early.
			frames.push(
				frame(
					{
						title: 'No swaps in the pass',
						detail: 'The pass compared every remaining pair and swapped none, so the array is already in order and the sort stops here.',
						array: a,
						locked: allIndices(n),
					},
					c,
				),
			);
			return frames;
		}
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'swaps'), array: a, locked: allIndices(n) }, c));
	return frames;
}

export function insertionSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'The first value is a sorted part of one. Each later value walks left until it sits in place.', array: a, locked: n > 0 ? [0] : [] }, c),
	];

	for (let i = 1; i < n; i++) {
		frames.push(
			frame({ title: `Take ${a[i]}`, detail: `${a[i]} moves left through the sorted part to find its place.`, array: a, active: [i], locked: allIndices(i) }, c),
		);
		let j = i;
		while (j > 0) {
			c.comparisons += 1;
			const left = a[j - 1]!;
			const here = a[j]!;
			frames.push(
				frame(
					{
						title: `Compare ${left} and ${here}`,
						detail: left > here ? `${left} is larger than ${here}, so the pair swaps.` : `${left} is not larger than ${here}, so ${here} stops here.`,
						array: a,
						active: [j - 1, j],
						locked: allIndices(i),
					},
					c,
				),
			);
			if (left <= here) break;
			a[j - 1] = here;
			a[j] = left;
			c.swaps += 1;
			frames.push(
				frame({ title: `Move ${here} left`, detail: `${here} steps one slot left, into the sorted part.`, array: a, write: [j - 1, j], locked: allIndices(i) }, c),
			);
			j -= 1;
		}
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'swaps'), array: a, locked: allIndices(n) }, c));
	return frames;
}

export function selectionSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Each pass finds the smallest value left and swaps it into the next position of the sorted prefix.', array: a }, c),
	];
	const locked: number[] = [];

	for (let i = 0; i < n; i++) {
		let min = i;
		for (let j = i + 1; j < n; j++) {
			c.comparisons += 1;
			const candidate = a[j]!;
			const best = a[min]!;
			frames.push(
				frame(
					{
						title: `Compare ${candidate} and ${best}`,
						detail: candidate < best ? `${candidate} is smaller, so it becomes the new minimum.` : `${candidate} is not smaller than the minimum ${best}.`,
						array: a,
						active: [j, min],
						locked: [...locked],
					},
					c,
				),
			);
			if (candidate < best) min = j;
		}
		if (min !== i) {
			const old = a[i]!;
			const chosen = a[min]!;
			a[i] = chosen;
			a[min] = old;
			c.swaps += 1;
			frames.push(
				frame({ title: `Swap ${chosen} into place`, detail: `${chosen}, the smallest left, swaps to index ${i}.`, array: a, write: [i, min], locked: [...locked] }, c),
			);
		}
		locked.push(i);
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'swaps'), array: a, locked: allIndices(n) }, c));
	return frames;
}

export function shellSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Insertion sort over large gaps first, then smaller ones, so values move a long way in few steps.', array: a }, c),
	];

	for (let gap = n >> 1; gap > 0; gap >>= 1) {
		frames.push(frame({ title: `Gap ${gap}`, detail: `The pass compares values ${gap} apart, so it sorts ${gap} interleaved runs at once.`, array: a }, c));
		for (let i = gap; i < n; i++) {
			let j = i;
			while (j >= gap) {
				c.comparisons += 1;
				const far = a[j - gap]!;
				const here = a[j]!;
				frames.push(
					frame(
						{
							title: `Compare ${far} and ${here}`,
							detail: far > here ? `${far} is larger than ${here}, ${gap} slots away, so the pair swaps.` : `${far} and ${here} are in order at distance ${gap}.`,
							array: a,
							active: [j - gap, j],
						},
						c,
					),
				);
				if (far <= here) break;
				a[j - gap] = here;
				a[j] = far;
				c.swaps += 1;
				frames.push(frame({ title: `Move ${here}`, detail: `${here} moves ${gap} slots left.`, array: a, write: [j - gap, j] }, c));
				j -= gap;
			}
		}
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'swaps'), array: a, locked: allIndices(n) }, c));
	return frames;
}

export function mergeSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Split the array in half, sort each half the same way, then merge the two sorted halves into one.', array: a }, c),
	];

	function bufferRow(lo: number, hi: number, out: number[]): AlgoRow[] {
		return [{ label: 'merge buffer', buckets: [{ label: `${lo} to ${hi}`, items: [...out], active: true }] }];
	}

	function merge(lo: number, mid: number, hi: number) {
		const out: number[] = [];
		let i = lo;
		let j = mid + 1;
		while (i <= mid && j <= hi) {
			c.comparisons += 1;
			const left = a[i]!;
			const right = a[j]!;
			const takeLeft = left <= right;
			frames.push(
				frame(
					{
						title: `Compare ${left} and ${right}`,
						detail: `${takeLeft ? `${left} is no larger` : `${right} is smaller`}, so ${takeLeft ? left : right} is taken into the buffer next.`,
						array: a,
						active: [i, j],
						window: [lo, hi],
						aux: bufferRow(lo, hi, out),
					},
					c,
				),
			);
			if (takeLeft) {
				out.push(left);
				i += 1;
			} else {
				out.push(right);
				j += 1;
			}
		}
		while (i <= mid) out.push(a[i++]!);
		while (j <= hi) out.push(a[j++]!);
		// Copy the completed buffer back over the run in one move, so the primary
		// row is always a real array rather than a half-overwritten one.
		for (let k = 0; k < out.length; k++) a[lo + k] = out[k]!;
		c.swaps += out.length;
		frames.push(
			frame(
				{
					title: `Merge ${lo} to ${hi}`,
					detail: `The buffer [${out.join(', ')}] is the two runs in order, and it is copied back over indices ${lo} to ${hi}.`,
					array: a,
					write: range(lo, hi),
					window: [lo, hi],
					aux: bufferRow(lo, hi, out),
				},
				c,
			),
		);
	}

	function sortRange(lo: number, hi: number) {
		if (lo >= hi) return;
		const mid = (lo + hi) >> 1;
		sortRange(lo, mid);
		sortRange(mid + 1, hi);
		merge(lo, mid, hi);
	}
	sortRange(0, n - 1);

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'writes'), array: a, locked: allIndices(n) }, c));
	return frames;
}

export function quickSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Pick a pivot, move the smaller values to its left and the larger to its right, then sort each side the same way.', array: a }, c),
	];
	const locked: number[] = [];

	function partition(lo: number, hi: number) {
		const pivot = a[hi]!;
		frames.push(
			frame({ title: `Partition ${lo} to ${hi}`, detail: `The pivot is ${pivot}, the last value in this range.`, array: a, pivot: hi, window: [lo, hi], locked: [...locked] }, c),
		);
		let i = lo;
		for (let j = lo; j < hi; j++) {
			c.comparisons += 1;
			const v = a[j]!;
			frames.push(
				frame(
					{
						title: `Compare ${v} and ${pivot}`,
						detail: v < pivot ? `${v} is smaller than the pivot, so it crosses to the left side.` : `${v} is not smaller than the pivot, so it stays on the right for now.`,
						array: a,
						active: [j],
						pivot: hi,
						window: [lo, hi],
						locked: [...locked],
					},
					c,
				),
			);
			if (v < pivot) {
				if (i !== j) {
					const other = a[i]!;
					a[i] = v;
					a[j] = other;
					c.swaps += 1;
					frames.push(
						frame({ title: `Swap ${v} and ${other}`, detail: `${v} moves to index ${i}, on the left side of the pivot.`, array: a, write: [i, j], pivot: hi, window: [lo, hi], locked: [...locked] }, c),
					);
				}
				i += 1;
			}
		}
		if (i !== hi) {
			const other = a[i]!;
			a[i] = pivot;
			a[hi] = other;
			c.swaps += 1;
		}
		locked.push(i);
		frames.push(
			frame({ title: `Place the pivot ${pivot}`, detail: `${pivot} lands at index ${i}, its final place, with smaller values to its left and larger to its right.`, array: a, write: [i], locked: [...locked] }, c),
		);
		return i;
	}

	function sortRange(lo: number, hi: number) {
		if (lo > hi) return;
		if (lo === hi) {
			locked.push(lo);
			frames.push(frame({ title: `Lock ${a[lo]}`, detail: `Index ${lo} holds a single value, so it is already in place.`, array: a, locked: [...locked] }, c));
			return;
		}
		const p = partition(lo, hi);
		sortRange(lo, p - 1);
		sortRange(p + 1, hi);
	}
	sortRange(0, n - 1);

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'swaps'), array: a, locked: allIndices(n) }, c));
	return frames;
}

export function heapSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Rearrange the array into a max-heap, then repeatedly move the largest value, at the root, to the end.', array: a }, c),
	];
	const locked: number[] = [];

	function siftDown(root: number, size: number) {
		let r = root;
		for (;;) {
			const left = 2 * r + 1;
			const right = 2 * r + 2;
			let big = r;
			if (left < size) {
				c.comparisons += 1;
				frames.push(
					frame(
						{
							title: `Compare child ${a[left]} with ${a[big]}`,
							detail: `The left child ${a[left]} is checked against ${a[big]}, the largest seen so far in this sift.`,
							array: a,
							active: [left, big],
							window: [0, size - 1],
							locked: [...locked],
						},
						c,
					),
				);
				if (a[left]! > a[big]!) big = left;
			}
			if (right < size) {
				c.comparisons += 1;
				frames.push(
					frame(
						{
							title: `Compare child ${a[right]} with ${a[big]}`,
							detail: `The right child ${a[right]} is checked against ${a[big]}, the largest seen so far.`,
							array: a,
							active: [right, big],
							window: [0, size - 1],
							locked: [...locked],
						},
						c,
					),
				);
				if (a[right]! > a[big]!) big = right;
			}
			if (big === r) break;
			const t = a[r]!;
			a[r] = a[big]!;
			a[big] = t;
			c.swaps += 1;
			frames.push(
				frame({ title: `Swap up ${a[r]}`, detail: `The larger child ${a[r]} rises to index ${r}.`, array: a, write: [r, big], window: [0, size - 1], locked: [...locked] }, c),
			);
			r = big;
		}
	}

	for (let start = (n >> 1) - 1; start >= 0; start--) siftDown(start, n);
	frames.push(frame({ title: 'Heap built', detail: 'Every parent is now at least as large as its children, so the largest value is at the root.', array: a, window: n ? [0, n - 1] : null, locked: [...locked] }, c));

	for (let end = n - 1; end > 0; end--) {
		const t = a[0]!;
		a[0] = a[end]!;
		a[end] = t;
		c.swaps += 1;
		locked.push(end);
		frames.push(
			frame({ title: `Move ${a[end]} to the end`, detail: `The root, the largest value, swaps to index ${end}, its final place.`, array: a, write: [0, end], window: [0, end - 1], locked: [...locked] }, c),
		);
		siftDown(0, end);
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'swaps'), array: a, locked: allIndices(n) }, c));
	return frames;
}

export function countingSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Count how often each value appears, turn the counts into positions, then write each value to its place.', array: a }, c),
	];
	if (n === 0) {
		frames.push(frame({ title: 'Sorted', detail: 'There is nothing to sort.', array: a, locked: [] }, c));
		return frames;
	}

	const min = Math.min(...a);
	const max = Math.max(...a);
	const size = max - min + 1;
	const counts = new Array<number>(size).fill(0);

	const countRow = (activeValue?: number): AlgoRow[] => [
		{
			label: 'counts',
			buckets: counts.map((value, i) => ({ label: String(min + i), items: [value], active: activeValue === min + i })),
		},
	];
	const out: (number | undefined)[] = new Array(n).fill(undefined);
	const outRow = (activeIndex?: number): AlgoRow[] => [
		{
			label: 'output',
			buckets: out.map((value, i) => ({ label: String(i), items: value === undefined ? [] : [value], active: activeIndex === i })),
		},
	];

	for (let i = 0; i < n; i++) {
		const v = a[i]!;
		counts[v - min] = counts[v - min]! + 1;
		c.swaps += 1;
		frames.push(
			frame({ title: `Count ${v}`, detail: `The count for ${v} rises to ${counts[v - min]}.`, array: a, active: [i], aux: countRow(v) }, c),
		);
	}

	for (let i = 1; i < size; i++) {
		counts[i] = counts[i]! + counts[i - 1]!;
		frames.push(
			frame({ title: `Add counts up to ${min + i}`, detail: `The running total reaches ${counts[i]}, the number of values at most ${min + i}.`, array: a, aux: countRow(min + i) }, c),
		);
	}

	for (let i = n - 1; i >= 0; i--) {
		const v = a[i]!;
		counts[v - min] = counts[v - min]! - 1;
		const pos = counts[v - min]!;
		out[pos] = v;
		c.swaps += 1;
		frames.push(
			frame({ title: `Place ${v}`, detail: `${v} goes to index ${pos}, its final position, working from the right so equal values keep their order.`, array: a, active: [i], aux: [...countRow(v), ...outRow(pos)] }, c),
		);
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'writes'), array: out.map((value) => value ?? 0), locked: allIndices(n) }, c));
	return frames;
}

function digitRow(buckets: number[][], activeDigit?: number): AlgoRow[] {
	return [{ label: 'digit buckets', buckets: buckets.map((items, d) => ({ label: String(d), items: [...items], active: d === activeDigit })) }];
}

function placeName(exp: number): string {
	if (exp === 1) return 'units';
	if (exp === 10) return 'tens';
	if (exp === 100) return 'hundreds';
	if (exp === 1000) return 'thousands';
	return `10^${Math.round(Math.log10(exp))}`;
}

export function radixSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Sort by the units digit, then the tens, then the hundreds, so the order settles from the least significant digit up.', array: a }, c),
	];
	if (n === 0) {
		frames.push(frame({ title: 'Sorted', detail: 'There is nothing to sort.', array: a, locked: [] }, c));
		return frames;
	}
	const max = Math.max(...a, 0);
	let working = [...a];
	const outRow = (out: (number | undefined)[], active?: number): AlgoRow[] => [
		{ label: 'output', buckets: out.map((value, i) => ({ label: String(i), items: value === undefined ? [] : [value], active: active === i })) },
	];

	for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
		const name = placeName(exp);
		const buckets: number[][] = Array.from({ length: 10 }, () => []);
		for (let i = 0; i < n; i++) {
			const v = working[i]!;
			const d = Math.floor(v / exp) % 10;
			buckets[d]!.push(v);
			c.swaps += 1;
			frames.push(
				frame({ title: `Digit ${d}`, detail: `${v} has digit ${d} in the ${name} place, so it goes to bucket ${d}.`, array: working, active: [i], aux: digitRow(buckets, d) }, c),
			);
		}
		const out: (number | undefined)[] = new Array(n).fill(undefined);
		let k = 0;
		for (let d = 0; d < 10; d++) {
			for (const v of buckets[d]!) {
				out[k] = v;
				c.swaps += 1;
				frames.push(
					frame({ title: `Collect from bucket ${d}`, detail: `${v} is taken from bucket ${d} and placed at index ${k} of the next order.`, array: working, write: [k], aux: [...digitRow(buckets, d), ...outRow(out, k)] }, c),
				);
				k += 1;
			}
		}
		working = out.map((value) => value ?? 0);
		frames.push(frame({ title: `Pass on the ${name} place done`, detail: `The array is now ordered by the ${name} digit.`, array: working, aux: digitRow(buckets) }, c));
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'writes'), array: working, locked: allIndices(n) }, c));
	return frames;
}

function bucketRow(buckets: number[][], activeBucket?: number, min = 0, span = 1): AlgoRow[] {
	return [
		{
			label: 'value buckets',
			buckets: buckets.map((items, b) => {
				const lo = (min + (b / buckets.length) * span).toFixed(2);
				const hi = (min + ((b + 1) / buckets.length) * span).toFixed(2);
				return { label: `${lo}–${hi}`, items: [...items], active: b === activeBucket };
			}),
		},
	];
}

/** An in-place insertion sort for one bucket, counting comparisons but drawing no
 *  frames: the bucket is sorted as a single move in the reader's view. */
function sortBucketInPlace(bucket: number[], c: Counter): void {
	for (let i = 1; i < bucket.length; i++) {
		let j = i;
		while (j > 0) {
			c.comparisons += 1;
			if (bucket[j - 1]! <= bucket[j]!) break;
			const t = bucket[j - 1]!;
			bucket[j - 1] = bucket[j]!;
			bucket[j] = t;
			j -= 1;
		}
	}
}

export function bucketSort(input: number[]): AlgoFrame[] {
	const a = [...input];
	const n = a.length;
	const c: Counter = { comparisons: 0, swaps: 0 };
	const frames: AlgoFrame[] = [
		frame({ title: 'Start', detail: 'Spread the values into buckets by size, sort each small bucket, then read the buckets out in order.', array: a }, c),
	];
	if (n === 0) {
		frames.push(frame({ title: 'Sorted', detail: 'There is nothing to sort.', array: a, locked: [] }, c));
		return frames;
	}

	const min = Math.min(...a);
	const max = Math.max(...a);
	const span = max - min || 1;
	const k = Math.max(1, Math.ceil(Math.sqrt(n)));
	const buckets: number[][] = Array.from({ length: k }, () => []);

	for (let i = 0; i < n; i++) {
		const v = a[i]!;
		let b = Math.floor(((v - min) / span) * k);
		if (b >= k) b = k - 1;
		buckets[b]!.push(v);
		c.swaps += 1;
		frames.push(
			frame({ title: `Bucket ${v}`, detail: `${v} falls into bucket ${b} of ${k}.`, array: a, active: [i], aux: bucketRow(buckets, b, min, span) }, c),
		);
	}

	for (let b = 0; b < k; b++) {
		const before = [...buckets[b]!];
		sortBucketInPlace(buckets[b]!, c);
		frames.push(
			frame(
				{
					title: `Sort bucket ${b}`,
					detail: before.length <= 1 ? `Bucket ${b} holds ${before.length} value, so there is nothing to sort.` : `Bucket ${b} goes from [${before.join(', ')}] to [${buckets[b]!.join(', ')}].`,
					array: a,
					aux: bucketRow(buckets, b, min, span),
				},
				c,
			),
		);
	}

	const out: number[] = [];
	const outRow = (): AlgoRow[] => [
		{ label: 'sorted row', buckets: Array.from({ length: n }, (_, i) => ({ label: String(i), items: i < out.length ? [out[i]!] : [], active: i === out.length - 1 })) },
	];
	for (let b = 0; b < k; b++) {
		for (const v of buckets[b]!) {
			out.push(v);
			c.swaps += 1;
			frames.push(
				frame({ title: `Collect ${v}`, detail: `${v} leaves bucket ${b} and takes index ${out.length - 1} of the sorted row.`, array: a, aux: [...bucketRow(buckets, b, min, span), ...outRow()] }, c),
			);
		}
	}

	frames.push(frame({ title: 'Sorted', detail: summary(c, 'writes'), array: out, locked: allIndices(n) }, c));
	return frames;
}
