/**
 * The five containers the builder ships with, as data. Each is a spec, a state to
 * start from, and a short script of operations Play mode walks. They are the ones
 * a reader meets right after the array and the list: a stack, a queue, a deque, a
 * binary min-heap, and a max-heap used as a priority queue. The figure wrappers
 * hand one of these to the builder.
 */
import type { ContainerSpec, ContainerState, Operation } from './verdict';

export interface ContainerPreset {
	id: string;
	title: string;
	lede: string;
	caption: string;
	spec: ContainerSpec;
	initial: ContainerState;
	/** The canonical operations Play mode steps through, in order. */
	play: Operation[];
}

/** Wrap a row of values with stable ids, so a value can be tracked across frames. */
function linear(kind: 'stack' | 'queue' | 'deque', values: string[]): ContainerState {
	return { kind, items: values.map((value, i) => ({ id: `v${i + 1}`, value })) };
}

/** Wrap a heap array with stable ids, index 0 the root. */
function heap(values: number[]): ContainerState {
	return { kind: 'heap', items: values.map((value, i) => ({ id: `h${i + 1}`, value })) };
}

/** A stack: the last value in is the first value out. */
export const STACK_PRESET: ContainerPreset = {
	id: 'stack',
	title: 'A stack',
	lede: 'Push and pop at one end. The last value in is the first value out, which is what a call stack and an undo history both rely on.',
	spec: { kind: 'stack' },
	initial: linear('stack', ['A', 'B', 'C']),
	play: [{ kind: 'push', value: 'D' }, { kind: 'peek' }, { kind: 'pop' }, { kind: 'pop' }],
	caption:
		'A stack is last in, first out: the value pushed most recently is the first one popped. Push and pop both touch the top, so both cost O(1), and a peek reads the top without removing it. Popping an empty stack is the failure the verdict reports.',
};

/** A queue: the first value in is the first value out. */
export const QUEUE_PRESET: ContainerPreset = {
	id: 'queue',
	title: 'A queue',
	lede: 'Add at the back, remove at the front. The first value in is the first value out, which is what a print queue and a task queue both rely on.',
	spec: { kind: 'queue' },
	initial: linear('queue', ['A', 'B', 'C']),
	play: [{ kind: 'enqueue', value: 'D' }, { kind: 'peek' }, { kind: 'dequeue' }, { kind: 'dequeue' }],
	caption:
		'A queue is first in, first out: the value that has waited longest leaves first. Enqueue adds at the back and dequeue removes from the front, so both cost O(1). Dequeuing an empty queue is the failure the verdict reports.',
};

/** A deque: both ends are open. */
export const DEQUE_PRESET: ContainerPreset = {
	id: 'deque',
	title: 'A deque',
	lede: 'Add and remove at either end. A deque is a stack and a queue at once, and every end operation costs O(1).',
	spec: { kind: 'deque' },
	initial: linear('deque', ['B', 'C']),
	play: [
		{ kind: 'pushFront', value: 'A' },
		{ kind: 'pushBack', value: 'D' },
		{ kind: 'peekFront' },
		{ kind: 'popBack' },
		{ kind: 'popFront' },
	],
	caption:
		'A deque allows both ends. Push and pop at the front or the back, each in O(1), so one structure can act as a stack, a queue, or both at once. The trade is a little more bookkeeping than either single-ended container.',
};

/** A binary min-heap: the root is the minimum, and the array is not sorted. */
export const HEAP_PRESET: ContainerPreset = {
	id: 'heap',
	title: 'A binary min-heap',
	lede: 'A tree kept in an array. Watch an insert sift up and an extract sift down, and see why the root is the minimum even though the array is not sorted.',
	spec: { kind: 'heap', order: 'min' },
	initial: heap([1, 3, 2, 7, 5]),
	play: [{ kind: 'insert', value: '0' }, { kind: 'extract' }, { kind: 'extract' }],
	caption:
		'A binary heap is a tree stored in an array, where index 0 is the root. It keeps the heap property, every parent no larger than its children, so the root is the minimum. That is weaker than sorted: the array is not in order, but the extreme value is always at the root. Insert appends and sifts up; extract takes the root, moves the last slot up, and sifts down. Both cost O(log n).',
};

/** A max-heap used as a priority queue: the largest number is the highest priority. */
export const PRIORITY_QUEUE_PRESET: ContainerPreset = {
	id: 'priority-queue',
	title: 'A priority queue',
	lede: 'A heap used for its real job: always serve the most urgent item next. Insert and extract each cost O(log n).',
	spec: { kind: 'heap', order: 'max' },
	initial: heap([9, 7, 8, 3, 5]),
	play: [{ kind: 'insert', value: '10' }, { kind: 'extract' }, { kind: 'extract' }],
	caption:
		'A priority queue is the job a heap does: hand it items with priorities and it always returns the most urgent. Here the largest number is the highest priority, so the heap is a max-heap and the root is the next item to serve. Insert and extract each cost O(log n).',
};
