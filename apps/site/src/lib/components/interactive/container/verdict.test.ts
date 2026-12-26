import { describe, expect, it } from 'vitest';
import {
	heapify,
	isHeap,
	leftChild,
	operationKindsFor,
	outranks,
	parentIndex,
	rightChild,
	siftDown,
	siftUp,
	takesValue,
	verdict,
	type HeapState,
	type LinearState,
} from './verdict';

const stackSpec = { kind: 'stack' as const };
const queueSpec = { kind: 'queue' as const };
const dequeSpec = { kind: 'deque' as const };
const minHeapSpec = { kind: 'heap' as const, order: 'min' as const };
const maxHeapSpec = { kind: 'heap' as const, order: 'max' as const };

const stack = (...items: string[]): LinearState => ({ kind: 'stack', items: items.map((value, i) => ({ id: `v${i + 1}`, value })) });
const queue = (...items: string[]): LinearState => ({ kind: 'queue', items: items.map((value, i) => ({ id: `v${i + 1}`, value })) });
const deque = (...items: string[]): LinearState => ({ kind: 'deque', items: items.map((value, i) => ({ id: `v${i + 1}`, value })) });
const heap = (items: number[]): HeapState => ({ kind: 'heap', items: items.map((value, i) => ({ id: `h${i + 1}`, value })) });

describe('stack verdicts', () => {
	it('pushes on top in constant time', () => {
		const v = verdict(stackSpec, stack('A', 'B'), { kind: 'push', value: 'C' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});

	it('refuses to pop an empty stack', () => {
		const v = verdict(stackSpec, stack(), { kind: 'pop' });
		expect(v.valid).toBe(false);
		expect(v.cost).toBe('not possible');
	});

	it('refuses to peek an empty stack', () => {
		expect(verdict(stackSpec, stack(), { kind: 'peek' }).valid).toBe(false);
	});

	it('refuses a push with no value', () => {
		expect(verdict(stackSpec, stack('A'), { kind: 'push', value: '' }).valid).toBe(false);
	});

	it('names the top value on a pop', () => {
		const v = verdict(stackSpec, stack('A', 'B', 'C'), { kind: 'pop' });
		expect(v.valid).toBe(true);
		expect(v.why).toContain('C');
	});

	it('refuses a queue operation on a stack', () => {
		expect(verdict(stackSpec, stack('A'), { kind: 'enqueue', value: 'B' }).valid).toBe(false);
	});
});

describe('queue verdicts', () => {
	it('enqueues at the back in constant time', () => {
		const v = verdict(queueSpec, queue('A'), { kind: 'enqueue', value: 'B' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});

	it('refuses to dequeue an empty queue', () => {
		expect(verdict(queueSpec, queue(), { kind: 'dequeue' }).valid).toBe(false);
	});

	it('names the front value on a dequeue, the one that waited longest', () => {
		const v = verdict(queueSpec, queue('A', 'B', 'C'), { kind: 'dequeue' });
		expect(v.valid).toBe(true);
		expect(v.why).toContain('A');
		expect(v.why).toContain('waited longest');
	});
});

describe('deque verdicts', () => {
	it('pushes at either end in constant time', () => {
		expect(verdict(dequeSpec, deque('B'), { kind: 'pushFront', value: 'A' }).cost).toBe('O(1)');
		expect(verdict(dequeSpec, deque('B'), { kind: 'pushBack', value: 'C' }).cost).toBe('O(1)');
	});

	it('pops at either end in constant time', () => {
		expect(verdict(dequeSpec, deque('A', 'B'), { kind: 'popFront' }).valid).toBe(true);
		expect(verdict(dequeSpec, deque('A', 'B'), { kind: 'popBack' }).valid).toBe(true);
	});

	it('refuses to pop an empty deque', () => {
		expect(verdict(dequeSpec, deque(), { kind: 'popFront' }).valid).toBe(false);
		expect(verdict(dequeSpec, deque(), { kind: 'popBack' }).valid).toBe(false);
	});

	it('refuses a stack-only operation on a deque', () => {
		expect(verdict(dequeSpec, deque('A'), { kind: 'push', value: 'B' }).valid).toBe(false);
	});
});

describe('heap verdicts', () => {
	it('inserts in logarithmic time', () => {
		const v = verdict(minHeapSpec, heap([1, 3, 2]), { kind: 'insert', value: '0' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(log n)');
	});

	it('inserts into an empty heap in constant time, with nothing to sift past', () => {
		const v = verdict(minHeapSpec, heap([]), { kind: 'insert', value: '4' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});

	it('refuses a value that is not a number', () => {
		expect(verdict(minHeapSpec, heap([1, 3]), { kind: 'insert', value: 'x' }).valid).toBe(false);
	});

	it('refuses an insert with no value', () => {
		expect(verdict(minHeapSpec, heap([1, 3]), { kind: 'insert', value: '' }).valid).toBe(false);
	});

	it('refuses to extract an empty heap', () => {
		expect(verdict(minHeapSpec, heap([]), { kind: 'extract' }).valid).toBe(false);
	});

	it('refuses to peek an empty heap', () => {
		expect(verdict(minHeapSpec, heap([]), { kind: 'peekRoot' }).valid).toBe(false);
	});

	it('reads the root in constant time', () => {
		const v = verdict(minHeapSpec, heap([1, 3, 2]), { kind: 'peekRoot' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
		expect(v.why).toContain('smallest');
	});

	it('calls the root the largest in a max-heap', () => {
		const v = verdict(maxHeapSpec, heap([9, 7, 8]), { kind: 'peekRoot' });
		expect(v.why).toContain('largest');
	});

	it('refuses a linear operation on a heap', () => {
		expect(verdict(minHeapSpec, heap([1]), { kind: 'push', value: '2' }).valid).toBe(false);
	});
});

describe('the heap index arithmetic', () => {
	it('finds the parent of a node', () => {
		expect(parentIndex(0)).toBe(-1);
		expect(parentIndex(1)).toBe(0);
		expect(parentIndex(2)).toBe(0);
		expect(parentIndex(3)).toBe(1);
		expect(parentIndex(4)).toBe(1);
		expect(parentIndex(5)).toBe(2);
	});

	it('finds the children of a node', () => {
		expect(leftChild(0)).toBe(1);
		expect(rightChild(0)).toBe(2);
		expect(leftChild(2)).toBe(5);
		expect(rightChild(2)).toBe(6);
	});

	it('ranks a smaller value above in a min-heap and a larger one in a max-heap', () => {
		expect(outranks(1, 2, 'min')).toBe(true);
		expect(outranks(2, 1, 'min')).toBe(false);
		expect(outranks(2, 1, 'max')).toBe(true);
	});
});

describe('the heap property', () => {
	it('holds for a valid min-heap that is not sorted', () => {
		expect(isHeap([1, 3, 2, 7, 5], 'min')).toBe(true);
	});

	it('fails when a child outranks its parent', () => {
		expect(isHeap([1, 3, 0], 'min')).toBe(false);
	});

	it('holds for a valid max-heap', () => {
		expect(isHeap([9, 7, 8, 3, 5], 'max')).toBe(true);
		expect(isHeap([9, 7, 8, 3, 5], 'min')).toBe(false);
	});
});

describe('sift up', () => {
	it('walks a new minimum to the root, recording each swap', () => {
		const { frames, result } = siftUp([1, 3, 2, 7, 5, 0], 'min');
		expect(result).toEqual([0, 3, 1, 7, 5, 2]);
		expect(frames).toHaveLength(2);
		expect(frames[0]).toMatchObject({ child: 5, parent: 2, moved: 0, displaced: 2 });
		expect(frames[1]).toMatchObject({ child: 2, parent: 0, moved: 0, displaced: 1 });
	});

	it('does nothing when the value already fits', () => {
		const { frames, result } = siftUp([1, 3, 2, 8], 'min');
		expect(frames).toHaveLength(0);
		expect(result).toEqual([1, 3, 2, 8]);
	});
});

describe('sift down', () => {
	it('promotes the smaller child until the parent fits', () => {
		const { frames, result } = siftDown([2, 3, 1, 7, 5], 'min');
		expect(result).toEqual([1, 3, 2, 7, 5]);
		expect(frames).toHaveLength(1);
		expect(frames[0]).toMatchObject({ child: 2, parent: 0, moved: 1, displaced: 2 });
	});

	it('does nothing when the root already outranks its children', () => {
		expect(siftDown([1, 3, 2], 'min').frames).toHaveLength(0);
	});
});

describe('heapify', () => {
	it('turns an arbitrary array into a valid heap', () => {
		const result = heapify([5, 4, 3, 2, 1], 'min');
		expect(isHeap(result, 'min')).toBe(true);
		expect(result).toEqual([1, 2, 3, 5, 4]);
	});

	it('leaves an already valid heap unchanged', () => {
		expect(heapify([1, 3, 2, 7, 5], 'min')).toEqual([1, 3, 2, 7, 5]);
	});
});

describe('the operation catalogue', () => {
	it('lists the operations each container offers', () => {
		expect(operationKindsFor(stackSpec)).toEqual(['push', 'pop', 'peek']);
		expect(operationKindsFor(queueSpec)).toEqual(['enqueue', 'dequeue', 'peek']);
		expect(operationKindsFor(dequeSpec)).toHaveLength(6);
		expect(operationKindsFor(minHeapSpec)).toEqual(['insert', 'extract', 'peekRoot']);
	});

	it('knows which operations carry a value', () => {
		expect(takesValue('push')).toBe(true);
		expect(takesValue('pop')).toBe(false);
		expect(takesValue('insert')).toBe(true);
		expect(takesValue('extract')).toBe(false);
	});
});

describe('the verdict core', () => {
	it('is pure: the same inputs give the same answer', () => {
		const state = stack('A', 'B');
		const a = verdict(stackSpec, state, { kind: 'push', value: 'C' });
		const b = verdict(stackSpec, state, { kind: 'push', value: 'C' });
		expect(a).toEqual(b);
	});

	it('refuses a spec and a state for different containers', () => {
		expect(verdict(stackSpec, heap([1]), { kind: 'peekRoot' }).valid).toBe(false);
	});

	it('never uses an em dash in the explanation', () => {
		const emDash = '\u2014';
		const samples = [
			verdict(stackSpec, stack('A'), { kind: 'pop' }),
			verdict(queueSpec, queue('A'), { kind: 'dequeue' }),
			verdict(dequeSpec, deque('A', 'B'), { kind: 'popBack' }),
			verdict(minHeapSpec, heap([1, 3, 2]), { kind: 'extract' }),
		];
		for (const v of samples) expect(v.why).not.toContain(emDash);
	});
});
