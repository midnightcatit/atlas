/**
 * The verdict core for the container builder. Given a container spec, the current
 * state, and an operation the reader is trying, it answers three questions: is the
 * operation possible, why, and what does it cost. It is pure and knows nothing
 * about the canvas, so the reasoning can be tested on its own, the way the
 * structure builder's verdict core is.
 *
 * The containers are the ones a reader meets right after the array and the list: a
 * stack (last in, first out), a queue (first in, first out), a deque (both ends),
 * and a binary heap, which is the array-backed tree behind a priority queue. The
 * heap helpers here (sift up, sift down, the parent and child arithmetic) are the
 * mechanics the array-backed layout rests on.
 */

export type ContainerKind = 'stack' | 'queue' | 'deque' | 'heap';

/** A stack: push and pop at one end. */
export interface StackSpec {
	kind: 'stack';
}

/** A queue: add at the back, remove from the front. */
export interface QueueSpec {
	kind: 'queue';
}

/** A deque: add and remove at either end. */
export interface DequeSpec {
	kind: 'deque';
}

/** A binary heap. `order` decides whether the root is the minimum or the maximum. */
export interface HeapSpec {
	kind: 'heap';
	order: 'min' | 'max';
}

export type ContainerSpec = StackSpec | QueueSpec | DequeSpec | HeapSpec;

/**
 * A value in a linear container. The `id` is stable for the life of the value, so
 * a value that steps forward when the front is removed can be tracked and drawn
 * moving rather than reprinted in its new position.
 */
export interface LinearItem {
	id: string;
	value: string;
}

/**
 * A linear container's state: the values from the front to the back. A stack reads
 * the last value as its top, a queue reads the first as its front, and a deque
 * reads both ends.
 */
export interface LinearState {
	kind: 'stack' | 'queue' | 'deque';
	items: LinearItem[];
}

/**
 * A value in a heap. The `id` travels with the value through a sift, so the two
 * values that swap can be seen moving between the parent slot and the child slot.
 */
export interface HeapItem {
	id: string;
	value: number;
}

/** A heap's state: the array the tree is stored in, index 0 the root. */
export interface HeapState {
	kind: 'heap';
	items: HeapItem[];
}

export type ContainerState = LinearState | HeapState;

export type OperationKind =
	| 'push'
	| 'pop'
	| 'peek'
	| 'enqueue'
	| 'dequeue'
	| 'pushFront'
	| 'pushBack'
	| 'popFront'
	| 'popBack'
	| 'peekFront'
	| 'peekBack'
	| 'insert'
	| 'extract'
	| 'peekRoot';

/** What the reader is trying to do. `value` is the pushed or inserted value. */
export interface Operation {
	kind: OperationKind;
	value?: string;
}

/** The answer: whether it is possible, why, and the cost. */
export interface Verdict {
	valid: boolean;
	why: string;
	cost: string;
}

const NOT_POSSIBLE = 'not possible';

/** True when an operation that needs a value was given none. */
function valueMissing(op: Operation): boolean {
	return op.value === undefined || op.value.trim() === '';
}

/** The operations a container offers, in the order the builder shows them. */
export function operationKindsFor(spec: ContainerSpec): OperationKind[] {
	if (spec.kind === 'stack') return ['push', 'pop', 'peek'];
	if (spec.kind === 'queue') return ['enqueue', 'dequeue', 'peek'];
	if (spec.kind === 'deque') return ['pushFront', 'pushBack', 'popFront', 'popBack', 'peekFront', 'peekBack'];
	return ['insert', 'extract', 'peekRoot'];
}

/** True when the operation carries a value the reader types. */
export function takesValue(kind: OperationKind): boolean {
	return (
		kind === 'push' ||
		kind === 'enqueue' ||
		kind === 'pushFront' ||
		kind === 'pushBack' ||
		kind === 'insert'
	);
}

/** The parent index of `i`, or -1 for the root. */
export function parentIndex(i: number): number {
	return i <= 0 ? -1 : Math.floor((i - 1) / 2);
}

/** The left child index of `i`. */
export function leftChild(i: number): number {
	return 2 * i + 1;
}

/** The right child index of `i`. */
export function rightChild(i: number): number {
	return 2 * i + 2;
}

/** True when `a` should sit above `b`: smaller for a min-heap, larger for a max-heap. */
export function outranks(a: number, b: number, order: 'min' | 'max'): boolean {
	return order === 'min' ? a < b : a > b;
}

/** True when every parent outranks its children, which is the heap property. */
export function isHeap(items: number[], order: 'min' | 'max'): boolean {
	for (let i = 1; i < items.length; i++) {
		const p = parentIndex(i);
		if (p >= 0 && outranks(items[i]!, items[p]!, order)) return false;
	}
	return true;
}

/** One swap of a sift, with the array after it and the two values that moved. */
export interface SiftFrame {
	items: number[];
	/** The child index, which now holds the value that fell. */
	child: number;
	/** The parent index, which now holds the value that rose. */
	parent: number;
	/** The value that rose from the child to the parent. */
	moved: number;
	/** The value that fell from the parent to the child. */
	displaced: number;
}

export interface SiftResult {
	frames: SiftFrame[];
	result: number[];
}

/**
 * Sift the value at `start` up toward the root, swapping with its parent while it
 * outranks it. Returns the swaps and the settled array. Pure: it copies the input.
 */
export function siftUp(items: number[], order: 'min' | 'max'): SiftResult {
	const a = [...items];
	const frames: SiftFrame[] = [];
	let i = a.length - 1;
	while (i > 0) {
		const p = parentIndex(i);
		if (!outranks(a[i]!, a[p]!, order)) break;
		const moved = a[i]!;
		const displaced = a[p]!;
		a[i] = displaced;
		a[p] = moved;
		frames.push({ items: [...a], child: i, parent: p, moved, displaced });
		i = p;
	}
	return { frames, result: a };
}

/**
 * Sift the value at `start` down toward the leaves, swapping with the child that
 * outranks the other, while one of them outranks it. Pure: it copies the input.
 */
export function siftDownAt(items: number[], start: number, order: 'min' | 'max'): SiftResult {
	const a = [...items];
	const frames: SiftFrame[] = [];
	const n = a.length;
	let i = start;
	while (true) {
		const l = leftChild(i);
		const r = rightChild(i);
		let best = i;
		if (l < n && outranks(a[l]!, a[best]!, order)) best = l;
		if (r < n && outranks(a[r]!, a[best]!, order)) best = r;
		if (best === i) break;
		const moved = a[best]!;
		const displaced = a[i]!;
		a[i] = moved;
		a[best] = displaced;
		frames.push({ items: [...a], child: best, parent: i, moved, displaced });
		i = best;
	}
	return { frames, result: a };
}

/** Sift the root down, the move an extract makes. */
export function siftDown(items: number[], order: 'min' | 'max'): SiftResult {
	return siftDownAt(items, 0, order);
}

/**
 * Build a heap from an arbitrary array by sifting down every parent from the last
 * one back to the root. This is what turns a plain array into a valid heap.
 */
export function heapify(items: number[], order: 'min' | 'max'): number[] {
	let a = [...items];
	for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) {
		a = siftDownAt(a, i, order).result;
	}
	return a;
}

function linearVerdict(spec: StackSpec | QueueSpec | DequeSpec, state: LinearState, op: Operation): Verdict {
	const n = state.items.length;
	const top = state.items[n - 1]?.value ?? '?';
	const front = state.items[0]?.value ?? '?';

	if (spec.kind === 'stack') {
		if (op.kind === 'push') {
			if (valueMissing(op)) return { valid: false, why: 'Enter a value to push first.', cost: NOT_POSSIBLE };
			return { valid: true, why: 'The value is placed on top, above the last one pushed.', cost: 'O(1)' };
		}
		if (op.kind === 'pop') {
			if (n === 0) return { valid: false, why: 'The stack is empty, so there is nothing to pop.', cost: NOT_POSSIBLE };
			return {
				valid: true,
				why: `The top value ${top} is removed, and the value below it becomes the new top.`,
				cost: 'O(1)',
			};
		}
		if (op.kind === 'peek') {
			if (n === 0) return { valid: false, why: 'The stack is empty, so there is nothing to peek at.', cost: NOT_POSSIBLE };
			return { valid: true, why: `The top value ${top} is read without removing it.`, cost: 'O(1)' };
		}
		return { valid: false, why: 'A stack is pushed and popped at one end only.', cost: NOT_POSSIBLE };
	}

	if (spec.kind === 'queue') {
		if (op.kind === 'enqueue') {
			if (valueMissing(op)) return { valid: false, why: 'Enter a value to enqueue first.', cost: NOT_POSSIBLE };
			return { valid: true, why: 'The value joins the back of the queue, behind everything already waiting.', cost: 'O(1)' };
		}
		if (op.kind === 'dequeue') {
			if (n === 0) return { valid: false, why: 'The queue is empty, so there is nothing to dequeue.', cost: NOT_POSSIBLE };
			return {
				valid: true,
				why: `The front value ${front}, the one that waited longest, leaves, and the rest step forward.`,
				cost: 'O(1)',
			};
		}
		if (op.kind === 'peek') {
			if (n === 0) return { valid: false, why: 'The queue is empty, so there is nothing to peek at.', cost: NOT_POSSIBLE };
			return { valid: true, why: `The front value ${front} is read without removing it.`, cost: 'O(1)' };
		}
		return { valid: false, why: 'A queue is added to at the back and removed from the front.', cost: NOT_POSSIBLE };
	}

	// deque
	if (op.kind === 'pushFront' || op.kind === 'pushBack') {
		if (valueMissing(op)) return { valid: false, why: 'Enter a value to push first.', cost: NOT_POSSIBLE };
		const end = op.kind === 'pushFront' ? 'front' : 'back';
		return { valid: true, why: `The value is placed at the ${end}, which a deque allows.`, cost: 'O(1)' };
	}
	if (op.kind === 'popFront' || op.kind === 'popBack') {
		if (n === 0) return { valid: false, why: 'The deque is empty, so there is nothing to remove.', cost: NOT_POSSIBLE };
		const end = op.kind === 'popFront' ? 'front' : 'back';
		const value = op.kind === 'popFront' ? front : top;
		return { valid: true, why: `The ${end} value ${value} is removed. A deque removes from either end.`, cost: 'O(1)' };
	}
	if (op.kind === 'peekFront' || op.kind === 'peekBack') {
		if (n === 0) return { valid: false, why: 'The deque is empty, so there is nothing to peek at.', cost: NOT_POSSIBLE };
		const end = op.kind === 'peekFront' ? 'front' : 'back';
		const value = op.kind === 'peekFront' ? front : top;
		return { valid: true, why: `The ${end} value ${value} is read without removing it.`, cost: 'O(1)' };
	}
	return { valid: false, why: 'A deque takes the stack and the queue operations at either end.', cost: NOT_POSSIBLE };
}

function heapVerdict(spec: HeapSpec, state: HeapState, op: Operation): Verdict {
	const n = state.items.length;
	const rootWord = spec.order === 'min' ? 'smallest' : 'largest';
	const parentWord = spec.order === 'min' ? 'larger' : 'smaller';
	const root = state.items[0]?.value ?? 0;

	if (op.kind === 'insert') {
		if (valueMissing(op)) return { valid: false, why: 'Enter a number to insert first.', cost: NOT_POSSIBLE };
		const v = Number(op.value);
		if (!Number.isFinite(v)) {
			return { valid: false, why: 'A heap holds numbers, so the value to insert must be a number.', cost: NOT_POSSIBLE };
		}
		if (n === 0) {
			return { valid: true, why: `The heap is empty, so ${v} becomes the root with nothing to sift past.`, cost: 'O(1)' };
		}
		return {
			valid: true,
			why: `${v} is appended at the end of the array, then sifted up until its parent is no ${parentWord} than it.`,
			cost: 'O(log n)',
		};
	}
	if (op.kind === 'extract') {
		if (n === 0) return { valid: false, why: 'The heap is empty, so there is nothing to extract.', cost: NOT_POSSIBLE };
		if (n === 1) {
			return { valid: true, why: `The root ${root}, the ${rootWord} value, is removed and the heap is left empty.`, cost: 'O(log n)' };
		}
		return {
			valid: true,
			why: `The root ${root}, the ${rootWord} value, is removed; the last array slot moves to the root and sifts down.`,
			cost: 'O(log n)',
		};
	}
	if (op.kind === 'peekRoot') {
		if (n === 0) return { valid: false, why: 'The heap is empty, so there is nothing to peek at.', cost: NOT_POSSIBLE };
		return { valid: true, why: `The root ${root} is the ${rootWord} value in the heap, read without removing it.`, cost: 'O(1)' };
	}
	return { valid: false, why: 'A binary heap inserts, extracts the root, and peeks at the root.', cost: NOT_POSSIBLE };
}

/**
 * The verdict for one operation against one state. Pure: same inputs, same
 * answer, no canvas and no clock.
 */
export function verdict(spec: ContainerSpec, state: ContainerState, op: Operation): Verdict {
	if (spec.kind === 'heap' && state.kind === 'heap') return heapVerdict(spec, state, op);
	if (spec.kind !== 'heap' && state.kind !== 'heap') return linearVerdict(spec, state, op);
	return { valid: false, why: 'The spec and the state are for different containers.', cost: NOT_POSSIBLE };
}
