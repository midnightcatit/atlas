import { describe, expect, it } from 'vitest';
import { applyOperation, bucketFor, maxExistingIndex, maxInsertIndex, operationLabel, stepsFor } from './model';
import { verdict, type ArrayState, type HashState, type ListState } from './verdict';

const arraySpec = { kind: 'array' as const, doubling: true };
const listSpec = { kind: 'linked-list' as const, tail: false, doubly: false };
const hashSpec = { kind: 'hash-table' as const, buckets: 4 };

const array = (values: string[], capacity = values.length): ArrayState => ({
	kind: 'array',
	items: values.map((value, i) => ({ id: `a${i + 1}`, value })),
	capacity,
});
const valuesOf = (state: ArrayState): string[] => state.items.map((it) => it.value);
const list = (...values: string[]): ListState => ({
	kind: 'linked-list',
	nodes: values.map((value, i) => ({ id: `n${i + 1}`, value })),
});
const hash = (buckets: string[][]): HashState => ({ kind: 'hash-table', buckets });

describe('applyOperation', () => {
	it('inserts into the middle of an array and keeps it contiguous', () => {
		const next = applyOperation(arraySpec, array(['A', 'B', 'C'], 8), { kind: 'insert', value: 'X', index: 1 });
		expect(next.kind === 'array' && valuesOf(next)).toEqual(['A', 'X', 'B', 'C']);
		expect(next.kind === 'array' && next.capacity).toBe(8);
	});

	it('doubles the buffer when a full array grows', () => {
		const next = applyOperation(arraySpec, array(['A', 'B', 'C', 'D']), { kind: 'insert', value: 'E' });
		expect(next.kind === 'array' && next.capacity).toBe(8);
		expect(next.kind === 'array' && valuesOf(next)).toEqual(['A', 'B', 'C', 'D', 'E']);
	});

	it('deletes from an array and closes the gap', () => {
		const next = applyOperation(arraySpec, array(['A', 'B', 'C'], 8), { kind: 'delete', index: 1 });
		expect(next.kind === 'array' && valuesOf(next)).toEqual(['A', 'C']);
	});

	it('moves a value within an array', () => {
		const next = applyOperation(arraySpec, array(['A', 'B', 'C', 'D'], 8), { kind: 'move', from: 0, index: 2 });
		expect(next.kind === 'array' && valuesOf(next)).toEqual(['B', 'C', 'A', 'D']);
	});

	it('gives a new list node a fresh id at the head', () => {
		const next = applyOperation(listSpec, list('A', 'B'), { kind: 'insert', value: 'Z', index: 0 });
		expect(next.kind === 'linked-list' && next.nodes.map((n) => n.value)).toEqual(['Z', 'A', 'B']);
		expect(next.kind === 'linked-list' && next.nodes[0]!.id).not.toBe('n1');
	});

	it('appends a key to a hash bucket', () => {
		const next = applyOperation(hashSpec, hash([[], [], ['dog'], []]), { kind: 'insert', value: 'owl' });
		const b = bucketFor(hashSpec, { kind: 'insert', value: 'owl' });
		expect(next.kind === 'hash-table' && next.buckets[b]).toEqual(['dog', 'owl']);
	});

	it('leaves the state unchanged for an impossible operation', () => {
		const state = array(['A', 'B']);
		const next = applyOperation({ kind: 'array', doubling: false }, state, { kind: 'insert', value: 'C' });
		expect(next).toBe(state);
	});
});

describe('stepsFor', () => {
	it('has no frames for an impossible operation', () => {
		expect(stepsFor(arraySpec, array(['A']), { kind: 'delete', index: 9 })).toEqual([]);
	});

	it('ends an array insert at the applied state', () => {
		const state = array(['A', 'B', 'C'], 8);
		const op = { kind: 'insert' as const, value: 'X', index: 1 };
		const steps = stepsFor(arraySpec, state, op);
		expect(steps.length).toBeGreaterThan(1);
		expect(steps.at(-1)!.state).toEqual(applyOperation(arraySpec, state, op));
	});

	it('walks the whole list to reach the tail without a tail pointer', () => {
		const state = list('A', 'B', 'C');
		const steps = stepsFor(listSpec, state, { kind: 'insert', value: 'Z', index: 3 });
		// One frame per node walked, plus the splice.
		expect(steps.length).toBe(4);
		expect(steps[0]!.focus).toEqual(['n1']);
	});

	it('reaches the tail in one frame when a tail pointer is kept', () => {
		const state = list('A', 'B', 'C');
		const steps = stepsFor({ kind: 'linked-list', tail: true, doubly: false }, state, {
			kind: 'insert',
			value: 'Z',
			index: 3,
		});
		expect(steps).toHaveLength(1);
	});

	it('compares the chain before adding a colliding hash key', () => {
		const state = hash([[], [], ['dog'], []]);
		const steps = stepsFor(hashSpec, state, { kind: 'insert', value: 'owl' });
		// Hash frame, one compare frame for dog, then the add frame.
		expect(steps.map((s) => s.title)).toEqual([
			expect.stringContaining('Hash'),
			expect.stringContaining('Compare dog'),
			expect.stringContaining('Add owl'),
		]);
	});

	it('writes an append into a free slot in a single frame', () => {
		const state = array(['A', 'B'], 4);
		const steps = stepsFor(arraySpec, state, { kind: 'insert', value: 'C' });
		expect(steps).toHaveLength(1);
		expect(steps[0]!.state).toEqual(applyOperation(arraySpec, state, { kind: 'insert', value: 'C' }));
	});
});

describe('element identity', () => {
	it('keeps a value id as it shifts one slot to the right', () => {
		const state = array(['A', 'B', 'C', 'D'], 8);
		const steps = stepsFor(arraySpec, state, { kind: 'insert', value: 'X', index: 1 });
		const frames = steps.filter((s) => s.title.startsWith('Shift'));
		expect(frames.length).toBe(3);
		// The same element id appears in every shift frame, so the renderer can
		// slide the value rather than reprint it at its new index.
		for (const s of frames) {
			expect(s.state.kind === 'array' && s.state.items.find((it) => it.value === 'D')?.id).toBe('a4');
		}
	});

	it('gives a new element a fresh id and preserves the ids it shifts past', () => {
		const state = array(['A', 'B'], 8);
		const next = applyOperation(arraySpec, state, { kind: 'insert', value: 'C', index: 1 });
		expect(next.kind === 'array' && valuesOf(next)).toEqual(['A', 'C', 'B']);
		if (next.kind !== 'array') return;
		const c = next.items.find((it) => it.value === 'C')!;
		expect(state.items.some((it) => it.id === c.id)).toBe(false);
		expect(next.items.find((it) => it.value === 'A')!.id).toBe('a1');
		expect(next.items.find((it) => it.value === 'B')!.id).toBe('a2');
	});

	it('keeps the moved element id when a move reorders the array', () => {
		const state = array(['A', 'B', 'C'], 8);
		const next = applyOperation(arraySpec, state, { kind: 'move', from: 0, index: 2 });
		expect(next.kind === 'array' && valuesOf(next)).toEqual(['B', 'C', 'A']);
		expect(next.kind === 'array' && next.items[2]!.id).toBe('a1');
	});

	it('marks the opening gap as a hole, not a value', () => {
		const state = array(['A', 'B', 'C'], 8);
		const steps = stepsFor(arraySpec, state, { kind: 'delete', index: 0 });
		const holes = steps.flatMap((s) => (s.state.kind === 'array' ? s.state.items.filter((it) => it.hole) : []));
		expect(holes.length).toBeGreaterThan(0);
		expect(holes.every((h) => h.value === '')).toBe(true);
	});
});

describe('operationLabel', () => {
	it('names a hash operation by its key, not by an index it does not have', () => {
		expect(operationLabel({ kind: 'insert', value: 'owl' }, hashSpec)).toBe('Insert key owl');
		expect(operationLabel({ kind: 'lookup', value: 'owl' }, hashSpec)).toBe('Lookup key owl');
	});

	it('names an array append and a middle insert differently', () => {
		expect(operationLabel({ kind: 'insert', value: 'E' }, arraySpec)).toBe('Append E');
		expect(operationLabel({ kind: 'insert', value: 'X', index: 1 }, arraySpec)).toBe('Insert X at index 1');
	});
});

describe('index helpers', () => {
	it('allows an insert at the length and an existing index one below', () => {
		const state = array(['A', 'B'], 4);
		expect(maxInsertIndex(state)).toBe(2);
		expect(maxExistingIndex(state)).toBe(1);
	});

	it('reports -1 for an empty structure', () => {
		expect(maxExistingIndex(list())).toBe(-1);
	});
});

describe('the model agrees with the verdict', () => {
	it('applies exactly the operations the verdict calls valid', () => {
		const state = list('A', 'B');
		const op = { kind: 'insert' as const, value: 'Z', index: 1 };
		expect(verdict(listSpec, state, op).valid).toBe(true);
		expect(applyOperation(listSpec, state, op)).not.toBe(state);
	});
});
