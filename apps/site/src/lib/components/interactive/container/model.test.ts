import { describe, expect, it } from 'vitest';
import {
	applyOperation,
	operationButtonLabel,
	operationLabel,
	playFrames,
	stepsFor,
} from './model';
import { verdict, type ContainerState, type HeapState, type LinearState } from './verdict';

const stackSpec = { kind: 'stack' as const };
const queueSpec = { kind: 'queue' as const };
const dequeSpec = { kind: 'deque' as const };
const minHeapSpec = { kind: 'heap' as const, order: 'min' as const };
const maxHeapSpec = { kind: 'heap' as const, order: 'max' as const };

const stack = (...items: string[]): LinearState => ({
	kind: 'stack',
	items: items.map((value, i) => ({ id: `v${i + 1}`, value })),
});
const queue = (...items: string[]): LinearState => ({
	kind: 'queue',
	items: items.map((value, i) => ({ id: `v${i + 1}`, value })),
});
const deque = (...items: string[]): LinearState => ({
	kind: 'deque',
	items: items.map((value, i) => ({ id: `v${i + 1}`, value })),
});
const heap = (items: number[]): HeapState => ({ kind: 'heap', items: items.map((value, i) => ({ id: `h${i + 1}`, value })) });

const valuesOf = (state: ContainerState): (string | number)[] => state.items.map((it) => it.value);
const idsOf = (state: ContainerState): string[] => state.items.map((it) => it.id);

describe('applyOperation', () => {
	it('pushes onto the top of a stack', () => {
		expect(valuesOf(applyOperation(stackSpec, stack('A', 'B'), { kind: 'push', value: 'C' }))).toEqual(['A', 'B', 'C']);
	});

	it('pops the top of a stack', () => {
		expect(valuesOf(applyOperation(stackSpec, stack('A', 'B'), { kind: 'pop' }))).toEqual(['A']);
	});

	it('enqueues at the back and dequeues from the front', () => {
		expect(valuesOf(applyOperation(queueSpec, queue('A'), { kind: 'enqueue', value: 'B' }))).toEqual(['A', 'B']);
		expect(valuesOf(applyOperation(queueSpec, queue('A', 'B'), { kind: 'dequeue' }))).toEqual(['B']);
	});

	it('pushes and pops at either end of a deque', () => {
		expect(valuesOf(applyOperation(dequeSpec, deque('B', 'C'), { kind: 'pushFront', value: 'A' }))).toEqual(['A', 'B', 'C']);
		expect(valuesOf(applyOperation(dequeSpec, deque('A', 'B', 'C'), { kind: 'popBack' }))).toEqual(['A', 'B']);
	});

	it('inserts into a heap and sifts up', () => {
		const next = applyOperation(minHeapSpec, heap([1, 3, 2, 7, 5]), { kind: 'insert', value: '0' });
		expect(valuesOf(next)).toEqual([0, 3, 1, 7, 5, 2]);
	});

	it('extracts the root of a heap and sifts down', () => {
		const next = applyOperation(minHeapSpec, heap([0, 3, 1, 7, 5, 2]), { kind: 'extract' });
		expect(valuesOf(next)).toEqual([1, 3, 2, 7, 5]);
	});

	it('empties a heap that held one value', () => {
		expect(valuesOf(applyOperation(minHeapSpec, heap([4]), { kind: 'extract' }))).toEqual([]);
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
		const applied = applyOperation(stackSpec, state, op);
		expect(valuesOf(steps[0]!.state)).toEqual(valuesOf(applied));
		expect(idsOf(steps[0]!.state)).toEqual(idsOf(applied));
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
		expect(valuesOf(steps.at(-1)!.state)).toEqual(valuesOf(applyOperation(minHeapSpec, state, op)));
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
		expect(valuesOf(steps.at(-1)!.state)).toEqual(valuesOf(applyOperation(minHeapSpec, state, op)));
	});

	it('ends a one-value extract with an empty heap', () => {
		const steps = stepsFor(minHeapSpec, heap([4]), { kind: 'extract' });
		expect(steps.map((s) => s.title)).toEqual(['Take the root 4', 'The heap is empty']);
	});
});

describe('value identity', () => {
	it('gives a pushed value a fresh id and leaves the rest alone', () => {
		const state = stack('A', 'B');
		const next = applyOperation(stackSpec, state, { kind: 'push', value: 'C' });
		expect(valuesOf(next)).toEqual(['A', 'B', 'C']);
		expect(idsOf(next).slice(0, 2)).toEqual(idsOf(state));
		// The new value's id is not one the stack already used, so the renderer
		// treats it as an arrival rather than a value that moved.
		expect(idsOf(state)).not.toContain(idsOf(next)[2]!);
	});

	it('keeps the remaining value ids when a queue dequeues and the rest step forward', () => {
		const state = queue('A', 'B', 'C');
		const next = applyOperation(queueSpec, state, { kind: 'dequeue' });
		expect(valuesOf(next)).toEqual(['B', 'C']);
		// B and C keep their ids, so they can be seen sliding one slot left.
		expect(idsOf(next)).toEqual(idsOf(state).slice(1));
	});

	it('keeps the other value ids when a deque pushes at the front', () => {
		const state = deque('B', 'C');
		const next = applyOperation(dequeSpec, state, { kind: 'pushFront', value: 'A' });
		expect(valuesOf(next)).toEqual(['A', 'B', 'C']);
		expect(idsOf(next).slice(1)).toEqual(idsOf(state));
	});

	it('keeps each value id through a heap sift up', () => {
		const state = heap([1, 3, 2, 7, 5]);
		const steps = stepsFor(minHeapSpec, state, { kind: 'insert', value: '0' });
		const startIds = new Set(idsOf(state));
		const appendedId = idsOf(steps[0]!.state).find((id) => !startIds.has(id))!;
		// The appended value keeps the same id in every frame and the settled heap,
		// so the renderer slides it from the end up to its place.
		for (const s of steps) {
			expect(s.state.items.find((it) => it.value === 0)!.id).toBe(appendedId);
		}
	});

	it('keeps the moved value id through a heap sift down', () => {
		const state = heap([0, 3, 1, 7, 5, 2]);
		const steps = stepsFor(minHeapSpec, state, { kind: 'extract' });
		const movedId = state.items.find((it) => it.value === 2)!.id;
		const promotedId = state.items.find((it) => it.value === 1)!.id;
		for (const s of steps) {
			const moved = s.state.items.find((it) => it.value === 2);
			if (moved) expect(moved.id).toBe(movedId);
			const promoted = s.state.items.find((it) => it.value === 1);
			if (promoted) expect(promoted.id).toBe(promotedId);
		}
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
		expect(valuesOf(frames.at(-1)!.state)).toEqual(['A']);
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
