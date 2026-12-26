import { describe, expect, it } from 'vitest';
import { applyOperation } from './model';
import {
	height,
	invariant,
	inOrderValues,
	run,
	verdict,
	type BTreeNode,
	type BinaryNode,
	type BTreeSpec,
	type BinarySpec,
	type Operation,
	type TreeSpec,
	type TreeState,
} from './verdict';

const bstSpec: BinarySpec = { kind: 'bst' };
const avlSpec: BinarySpec = { kind: 'avl', rebalance: true };
const avlNoRebalance: BinarySpec = { kind: 'avl', rebalance: false };
const rbSpec: BinarySpec = { kind: 'red-black', rebalance: true };
const btreeSpec: BTreeSpec = { kind: 'btree', order: 3, split: true };
const btreeNoSplit: BTreeSpec = { kind: 'btree', order: 3, split: false };

const node = (id: string, value: number, left: BinaryNode | null = null, right: BinaryNode | null = null): BinaryNode => ({
	id,
	value,
	color: 'black',
	left,
	right,
});

const bnode = (id: string, keys: number[], children: BTreeNode[] = []): BTreeNode => ({ id, keys, children });

function applyAll(spec: TreeSpec, state: TreeState, ops: Operation[]): TreeState {
	let current = state;
	for (const op of ops) current = applyOperation(spec, current, op);
	return current;
}

function inserts(values: number[]): Operation[] {
	return values.map((value) => ({ kind: 'insert' as const, value }));
}

describe('binary search tree', () => {
	it('keeps the search order after every insert and delete', () => {
		const ops: Operation[] = [...inserts([50, 30, 70, 20, 40, 60, 80]), { kind: 'delete', value: 30 }, { kind: 'insert', value: 45 }];
		let state: TreeState = { kind: 'bst', root: null };
		for (const op of ops) {
			state = applyOperation(bstSpec, state, op);
			expect(invariant(bstSpec, state).holds).toBe(true);
		}
		expect(inOrderValues((state as { root: BinaryNode | null }).root)).toEqual([20, 40, 45, 50, 60, 70, 80]);
	});

	it('degenerates into a chain under sorted inserts', () => {
		const state = applyAll(bstSpec, { kind: 'bst', root: null }, inserts([1, 2, 3, 4, 5]));
		expect(height((state as { root: BinaryNode | null }).root)).toBe(4);
	});

	it('replaces a two-child node with its in-order successor', () => {
		const start: TreeState = { kind: 'bst', root: node('r', 50, node('l', 30, node('a', 20), node('b', 40)), node('rr', 70)) };
		const state = applyOperation(bstSpec, start, { kind: 'delete', value: 30 });
		expect(inOrderValues((state as { root: BinaryNode | null }).root)).toEqual([20, 40, 50, 70]);
		expect(invariant(bstSpec, state).holds).toBe(true);
	});

	it('treats a duplicate insert as a valid no-op', () => {
		const start: TreeState = { kind: 'bst', root: node('r', 50) };
		const v = verdict(bstSpec, start, { kind: 'insert', value: 50 });
		expect(v.valid).toBe(true);
		expect(v.why).toContain('already');
		expect(applyOperation(bstSpec, start, { kind: 'insert', value: 50 })).toEqual(start);
	});

	it('reports a missing key as a valid lookup that finds nothing', () => {
		const start: TreeState = { kind: 'bst', root: node('r', 50, node('l', 30), node('rr', 70)) };
		const v = verdict(bstSpec, start, { kind: 'lookup', value: 42 });
		expect(v.valid).toBe(true);
		expect(v.why).toContain('not in the tree');
	});

	it('catches a broken search order in the invariant', () => {
		const broken: TreeState = { kind: 'bst', root: node('r', 50, node('l', 60), null) };
		const inv = invariant(bstSpec, broken);
		expect(inv.holds).toBe(false);
	});
});

describe('AVL tree', () => {
	it('rotates a right-leaning chain back to a balanced tree', () => {
		const state = applyAll(avlSpec, { kind: 'avl', root: null }, inserts([1, 2, 3]));
		const root = (state as { root: BinaryNode | null }).root!;
		expect(root.value).toBe(2);
		expect(height(root)).toBe(1);
		expect(invariant(avlSpec, state).holds).toBe(true);
	});

	it('keeps every balance factor within one across many inserts and deletes', () => {
		let state: TreeState = { kind: 'avl', root: null };
		const order = [10, 20, 30, 40, 50, 25, 5, 35, 45, 15, 1, 60, 55, 33, 22];
		for (const value of order) {
			state = applyOperation(avlSpec, state, { kind: 'insert', value });
			expect(invariant(avlSpec, state).holds).toBe(true);
		}
		for (const value of order) {
			state = applyOperation(avlSpec, state, { kind: 'delete', value });
			expect(invariant(avlSpec, state).holds).toBe(true);
		}
		expect((state as { root: BinaryNode | null }).root).toBeNull();
	});

	it('leaves the tree unbalanced when rebalancing is switched off', () => {
		const state = applyAll(avlNoRebalance, { kind: 'avl', root: null }, inserts([1, 2, 3]));
		expect(invariant(avlNoRebalance, state).holds).toBe(false);
		expect(invariant(avlNoRebalance, state).why).toContain('balance factor');
	});

	it('offers a rotation only when a node is out of balance', () => {
		const balanced: TreeState = { kind: 'avl', root: node('r', 2, node('l', 1), node('rr', 3)) };
		expect(verdict(avlSpec, balanced, { kind: 'rotate' }).valid).toBe(false);

		const unbalanced = applyAll(avlNoRebalance, { kind: 'avl', root: null }, inserts([1, 2, 3]));
		const v = verdict(avlSpec, unbalanced, { kind: 'rotate' });
		expect(v.valid).toBe(true);
		const rotated = applyOperation(avlSpec, unbalanced, { kind: 'rotate' });
		expect(invariant(avlSpec, rotated).holds).toBe(true);
	});
});

describe('red-black tree', () => {
	it('keeps the colour rules across a long insert and delete run', () => {
		let state: TreeState = { kind: 'red-black', root: null };
		const order = [10, 20, 30, 40, 50, 25, 5, 35, 45, 15, 1, 60, 55, 33, 22, 70, 65];
		for (const value of order) {
			state = applyOperation(rbSpec, state, { kind: 'insert', value });
			const inv = invariant(rbSpec, state);
			expect(inv.holds).toBe(true);
		}
		expect(((state as { root: BinaryNode | null }).root!).color).toBe('black');
		for (const value of order) {
			state = applyOperation(rbSpec, state, { kind: 'delete', value });
			expect(invariant(rbSpec, state).holds).toBe(true);
		}
		expect((state as { root: BinaryNode | null }).root).toBeNull();
	});

	it('stays valid under a shuffled insert and delete order', () => {
		const sequence = [15, 3, 27, 8, 22, 1, 19, 11, 30, 6, 24, 13, 2, 17, 9, 28, 5, 21, 14, 26, 4, 18, 10, 29, 7, 23, 16, 25, 12, 20];
		for (const spec of [avlSpec, rbSpec]) {
			let state: TreeState = spec.kind === 'avl' ? { kind: 'avl', root: null } : { kind: 'red-black', root: null };
			for (const value of sequence) {
				state = applyOperation(spec, state, { kind: 'insert', value });
				expect(invariant(spec, state).holds).toBe(true);
			}
			for (const value of [...sequence].reverse()) {
				state = applyOperation(spec, state, { kind: 'delete', value });
				expect(invariant(spec, state).holds).toBe(true);
			}
		}
	});

	it('reports the specific rule that a broken tree violates', () => {
		const redRoot: TreeState = { kind: 'red-black', root: { ...node('r', 50), color: 'red' } };
		expect(invariant(rbSpec, redRoot).why).toContain('root');
		const redRed: TreeState = {
			kind: 'red-black',
			root: {
				...node('r', 50, { ...node('l', 30, { ...node('ll', 20), color: 'red' }), color: 'red' }),
				color: 'black',
			},
		};
		expect(invariant(rbSpec, redRed).holds).toBe(false);
	});
});

describe('B-tree', () => {
	it('splits a full leaf and lifts the median into a new root', () => {
		const state = applyAll(btreeSpec, { kind: 'btree', root: null }, inserts([1, 2, 3]));
		const root = (state as { root: BTreeNode | null }).root!;
		expect(root.keys).toEqual([2]);
		expect(root.children.map((c) => c.keys)).toEqual([[1], [3]]);
		expect(invariant(btreeSpec, state).holds).toBe(true);
	});

	it('stays within the occupancy rules across many inserts and deletes', () => {
		let state: TreeState = { kind: 'btree', root: null };
		const order = Array.from({ length: 40 }, (_, i) => i + 1);
		for (const value of order) {
			state = applyOperation(btreeSpec, state, { kind: 'insert', value });
			expect(invariant(btreeSpec, state).holds).toBe(true);
		}
		for (const value of order) {
			state = applyOperation(btreeSpec, state, { kind: 'delete', value });
			expect(invariant(btreeSpec, state).holds).toBe(true);
		}
		expect((state as { root: BTreeNode | null }).root).toBeNull();
	});

	it('reports an overfull node when splitting is switched off', () => {
		const state = applyAll(btreeNoSplit, { kind: 'btree', root: null }, inserts([1, 2, 3]));
		const inv = invariant(btreeNoSplit, state);
		expect(inv.holds).toBe(false);
		expect(inv.why).toContain('more than');
	});

	it('offers a split only when a node is overfull', () => {
		const valid = applyAll(btreeSpec, { kind: 'btree', root: null }, inserts([1, 2, 3]));
		expect(verdict(btreeSpec, valid, { kind: 'split' }).valid).toBe(false);

		const overfull = applyAll(btreeNoSplit, { kind: 'btree', root: null }, inserts([1, 2, 3]));
		const v = verdict(btreeSpec, overfull, { kind: 'split' });
		expect(v.valid).toBe(true);
		expect(invariant(btreeSpec, applyOperation(btreeSpec, overfull, { kind: 'split' })).holds).toBe(true);
	});
});

describe('the verdict core', () => {
	it('is pure: the same inputs give the same answer', () => {
		const state: TreeState = { kind: 'bst', root: node('r', 50, node('l', 30), node('rr', 70)) };
		const a = verdict(bstSpec, state, { kind: 'insert', value: 40 });
		const b = verdict(bstSpec, state, { kind: 'insert', value: 40 });
		expect(a).toEqual(b);
	});

	it('reports the invariant of the resulting state', () => {
		const state = applyAll(avlSpec, { kind: 'avl', root: null }, inserts([1, 2, 3]));
		expect(verdict(avlSpec, state, { kind: 'insert', value: 4 }).invariant.holds).toBe(true);
	});

	it('has no frames for an impossible operation', () => {
		const balanced: TreeState = { kind: 'avl', root: node('r', 2, node('l', 1), node('rr', 3)) };
		expect(run(avlSpec, balanced, { kind: 'rotate' })).toBeNull();
	});

	it('never uses an em dash in the explanation', () => {
		const emDash = '\u2014';
		const samples = [
			verdict(bstSpec, { kind: 'bst', root: node('r', 50) }, { kind: 'insert', value: 60 }),
			verdict(avlSpec, { kind: 'avl', root: null }, { kind: 'insert', value: 1 }),
			verdict(rbSpec, { kind: 'red-black', root: null }, { kind: 'insert', value: 1 }),
			verdict(btreeSpec, { kind: 'btree', root: null }, { kind: 'insert', value: 1 }),
			verdict(avlSpec, { kind: 'avl', root: node('r', 2) }, { kind: 'rotate' }),
		];
		for (const v of samples) {
			expect(v.why).not.toContain(emDash);
			expect(v.invariant.why).not.toContain(emDash);
		}
	});
});
