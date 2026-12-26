import { describe, expect, it } from 'vitest';
import {
	applyOperation,
	operationButtonLabel,
	operationLabel,
	playFrames,
	stepsFor,
} from './model';
import { verdict, type HeapState, type LinearState } from './verdict';

const stackSpec = { kind: 'stack' as const };
const queueSpec = { kind: 'queue' as const };
const dequeSpec = { kind: 'deque' as const };
const minHeapSpec = { kind: 'heap' as const, order: 'min' as const };
const maxHeapSpec = { kind: 'heap' as const, order: 'max' as const };

const stack = (...items: string[]): LinearState => ({ kind: 'stack', items });
const queue = (...items: string[]): LinearState => ({ kind: 'queue', items });
const deque = (...items: string[]): LinearState => ({ kind: 'deque', items });
const heap = (items: number[]): HeapState => ({ kind: 'heap', items });

describe('applyOperation', () => {
	it('pushes onto the top of a stack', () => {
		expect(applyOperation(stackSpec, stack('A', 'B'), { kind: 'push', value: 'C' })).toEqual(stack('A', 'B', 'C'));
	});

	it('pops the top of a stack', () => {
		expect(applyOperation(stackSpec, stack('A', 'B'), { kind: 'pop' })).toEqual(stack('A'));
	});

	it('enqueues at the back and dequeues from the front', () => {
		expect(applyOperation(queueSpec, queue('A'), { kind: 'enqueue', value: 'B' })).toEqual(queue('A', 'B'));
		expect(applyOperation(queueSpec, queue('A', 'B'), { kind: 'dequeue' })).toEqual(queue('B'));
	});

	it('pushes and pops at either end of a deque', () => {
		expect(applyOperation(dequeSpec, deque('B', 'C'), { kind: 'pushFront', value: 'A' })).toEqual(deque('A', 'B', 'C'));
		expect(applyOperation(dequeSpec, deque('A', 'B', 'C'), { kind: 'popBack' })).toEqual(deque('A', 'B'));
	});

	it('inserts into a heap and sifts up', () => {
		const next = applyOperation(minHeapSpec, heap([1, 3, 2, 7, 5]), { kind: 'insert', value: '0' });
		expect(next).toEqual(heap([0, 3, 1, 7, 5, 2]));
	});

	it('extracts the root of a heap and sifts down', () => {
		const next = applyOperation(minHeapSpec, heap([0, 3, 1, 7, 5, 2]), { kind: 'extract' });
		expect(next).toEqual(heap([1, 3, 2, 7, 5]));
	});

	it('empties a heap that held one value', () => {
		expect(applyOperation(minHeapSpec, heap([4]), { kind: 'extract' })).toEqual(heap([]));
	});

	it('leaves the state unchanged for an impossible operation', () => {
		const state = stack();
		expect(applyOperation(stackSpec, state, { kind: 'pop' })).toBe(state);
	});
});

describe('stepsFor', () => {
	it('has no frames for an impossible operation', () => {
		expect(stepsFor(stackSpec, stack(), { kind: 'pop' })).toEqual([]);
	});

	it('pushes in a single frame that ends at the applied state', () => {
		const state = stack('A', 'B');
		const op = { kind: 'push' as const, value: 'C' };
		const steps = stepsFor(stackSpec, state, op);
		expect(steps).toHaveLength(1);
		expect(steps[0]!.state).toEqual(applyOperation(stackSpec, state, op));
	});

	it('walks a heap insert as append, sift up, then the settled heap', () => {
		const state = heap([1, 3, 2, 7, 5]);
		const op = { kind: 'insert' as const, value: '0' };
		const steps = stepsFor(minHeapSpec, state, op);
		expect(steps.map((s) => s.title)).toEqual([
			'Append 0',
			'Sift up: 0 rises',
			'Sift up: 0 rises',
			'The heap property holds',
		]);
		expect(steps.at(-1)!.state).toEqual(applyOperation(minHeapSpec, state, op));
	});

	it('walks a heap extract as take root, move last, sift down, then the settled heap', () => {
		const state = heap([0, 3, 1, 7, 5, 2]);
		const op = { kind: 'extract' as const };
		const steps = stepsFor(minHeapSpec, state, op);
		expect(steps.map((s) => s.title)).toEqual([
			'Take the root 0',
			'Move 2 to the root',
			'Sift down: 1 rises',
			'The heap property holds',
		]);
		expect(steps.at(-1)!.state).toEqual(applyOperation(minHeapSpec, state, op));
	});

	it('ends a one-value extract with an empty heap', () => {
		const steps = stepsFor(minHeapSpec, heap([4]), { kind: 'extract' });
		expect(steps.map((s) => s.title)).toEqual(['Take the root 4', 'The heap is empty']);
	});
});

describe('playFrames', () => {
	it('shows an impossible operation as one frame rather than skipping it', () => {
		const frames = playFrames(stackSpec, stack(), [{ kind: 'pop' }]);
		expect(frames).toHaveLength(1);
		expect(frames[0]!.title).toBe('Not possible');
		expect(frames[0]!.verdict.valid).toBe(false);
	});

	it('carries the state forward across operations', () => {
		const frames = playFrames(stackSpec, stack('A'), [
			{ kind: 'push', value: 'B' },
			{ kind: 'pop' },
		]);
		expect(frames.at(-1)!.state).toEqual(stack('A'));
	});
});

describe('operationLabel', () => {
	it('names a push by its value', () => {
		expect(operationLabel({ kind: 'push', value: 'D' })).toBe('Push D');
	});

	it('names a heap extract by the order it removes', () => {
		expect(operationLabel({ kind: 'extract' }, minHeapSpec)).toBe('Extract the smallest');
		expect(operationLabel({ kind: 'extract' }, maxHeapSpec)).toBe('Extract the largest');
	});

	it('names a root peek', () => {
		expect(operationLabel({ kind: 'peekRoot' }, minHeapSpec)).toBe('Peek the root');
	});
});

describe('operationButtonLabel', () => {
	it('reads the two-word deque operations as words', () => {
		expect(operationButtonLabel('pushFront')).toBe('push front');
		expect(operationButtonLabel('popBack')).toBe('pop back');
	});

	it('shortens a root peek to peek', () => {
		expect(operationButtonLabel('peekRoot')).toBe('peek');
	});

	it('leaves a single-word operation as it is', () => {
		expect(operationButtonLabel('insert')).toBe('insert');
	});
});

describe('the model agrees with the verdict', () => {
	it('applies exactly the operations the verdict calls valid', () => {
		const state = queue('A');
		const op = { kind: 'dequeue' as const };
		expect(verdict(queueSpec, state, op).valid).toBe(true);
		expect(applyOperation(queueSpec, state, op)).not.toBe(state);
	});
});
