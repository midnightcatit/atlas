import { describe, expect, it } from 'vitest';
import { applyOperation, describeTree, existingIds, opKindsFor, operationLabel, playFrames, stepsFor, suggestValue } from './model';
import { verdict, type BinaryNode, type BTreeSpec, type BinarySpec, type TreeState } from './verdict';

const bstSpec: BinarySpec = { kind: 'bst' };
const avlSpec: BinarySpec = { kind: 'avl', rebalance: true };
const rbSpec: BinarySpec = { kind: 'red-black', rebalance: true };
const btreeSpec: BTreeSpec = { kind: 'btree', order: 3, split: true };

const node = (id: string, value: number, left: BinaryNode | null = null, right: BinaryNode | null = null): BinaryNode => ({
	id,
	value,
	color: 'black',
	left,
	right,
});

describe('applyOperation', () => {
	it('applies a valid insert', () => {
		const start: TreeState = { kind: 'bst', root: node('r', 50) };
		const next = applyOperation(bstSpec, start, { kind: 'insert', value: 30 });
		expect(next).not.toEqual(start);
	});

	it('leaves the state unchanged for an impossible operation', () => {
		const balanced: TreeState = { kind: 'avl', root: node('r', 2, node('l', 1), node('rr', 3)) };
		const next = applyOperation(avlSpec, balanced, { kind: 'rotate' });
		expect(next).toBe(balanced);
	});
});

describe('stepsFor', () => {
	it('has no frames for an impossible operation', () => {
		const balanced: TreeState = { kind: 'avl', root: node('r', 2, node('l', 1), node('rr', 3)) };
		expect(stepsFor(avlSpec, balanced, { kind: 'rotate' })).toEqual([]);
	});

	it('ends an insert at the applied state', () => {
		const start: TreeState = { kind: 'bst', root: node('r', 50, node('l', 30), node('rr', 70)) };
		const op = { kind: 'insert' as const, value: 40 };
		const steps = stepsFor(bstSpec, start, op);
		expect(steps.length).toBeGreaterThan(1);
		expect(steps.at(-1)!.state).toEqual(applyOperation(bstSpec, start, op));
	});

	it('shows a rotation as its own frame for an AVL insert', () => {
		let state: TreeState = { kind: 'avl', root: null };
		const steps = stepsFor(avlSpec, state, { kind: 'insert', value: 1 });
		expect(steps.length).toBe(1);
		state = applyOperation(avlSpec, state, { kind: 'insert', value: 1 });
		state = applyOperation(avlSpec, state, { kind: 'insert', value: 2 });
		const rotateSteps = stepsFor(avlSpec, state, { kind: 'insert', value: 3 });
		expect(rotateSteps.some((s) => s.title.startsWith('Rotate'))).toBe(true);
	});

	it('shows a split as its own frame for a B-tree insert', () => {
		let state: TreeState = { kind: 'btree', root: null };
		state = applyOperation(btreeSpec, state, { kind: 'insert', value: 1 });
		state = applyOperation(btreeSpec, state, { kind: 'insert', value: 2 });
		const steps = stepsFor(btreeSpec, state, { kind: 'insert', value: 3 });
		expect(steps.some((s) => s.title.startsWith('Split'))).toBe(true);
	});
});

describe('playFrames', () => {
	it('keeps a frame for an impossible operation so its verdict is shown', () => {
		const balanced: TreeState = { kind: 'avl', root: node('r', 2, node('l', 1), node('rr', 3)) };
		const frames = playFrames(avlSpec, balanced, [{ kind: 'rotate' }]);
		expect(frames).toHaveLength(1);
		expect(frames[0]!.title).toBe('Not possible');
		expect(frames[0]!.verdict.valid).toBe(false);
	});

	it('walks a script and lands on the final state', () => {
		const start: TreeState = { kind: 'bst', root: node('r', 50) };
		const frames = playFrames(bstSpec, start, [
			{ kind: 'insert', value: 30 },
			{ kind: 'insert', value: 70 },
		]);
		const final = frames.at(-1)!.state as { root: BinaryNode | null };
		expect(final.root!.left!.value).toBe(30);
		expect(final.root!.right!.value).toBe(70);
	});
});

describe('labels and helpers', () => {
	it('names each operation', () => {
		expect(operationLabel({ kind: 'insert', value: 42 })).toBe('Insert 42');
		expect(operationLabel({ kind: 'delete', value: 7 })).toBe('Delete 7');
		expect(operationLabel({ kind: 'rotate' })).toBe('Rotate the unbalanced node');
	});

	it('offers the right operations per tree', () => {
		expect(opKindsFor(bstSpec)).toEqual(['insert', 'delete', 'lookup']);
		expect(opKindsFor(avlSpec)).toContain('rotate');
		expect(opKindsFor(btreeSpec)).toContain('split');
	});

	it('suggests a fresh value above the keys on screen', () => {
		expect(suggestValue({ kind: 'bst', root: node('r', 50) })).toBe(55);
		expect(suggestValue({ kind: 'bst', root: null })).toBe(10);
	});

	it('lists the node ids of a state', () => {
		const ids = existingIds({ kind: 'bst', root: node('r', 50, node('l', 30), node('rr', 70)) });
		expect([...ids].sort()).toEqual(['l', 'r', 'rr']);
	});

	it('describes a tree in order for a screen reader', () => {
		const state: TreeState = { kind: 'bst', root: node('r', 50, node('l', 30), node('rr', 70)) };
		expect(describeTree(state)).toBe('A binary search tree with keys in order: 30, 50, 70.');
	});
});

describe('the model agrees with the verdict', () => {
	it('applies exactly the operations the verdict calls valid', () => {
		const start: TreeState = { kind: 'bst', root: node('r', 50) };
		const op = { kind: 'insert' as const, value: 30 };
		expect(verdict(bstSpec, start, op).valid).toBe(true);
		expect(applyOperation(bstSpec, start, op)).not.toBe(start);
	});

	it('builds a valid red-black tree from a run of inserts', () => {
		let state: TreeState = { kind: 'red-black', root: null };
		for (const value of [5, 3, 8, 1, 4, 7, 9, 2, 6]) state = applyOperation(rbSpec, state, { kind: 'insert', value });
		expect(verdict(rbSpec, state, { kind: 'lookup', value: 6 }).valid).toBe(true);
	});
});
