import { describe, expect, it } from 'vitest';
import { layout } from './layout';
import type { BinaryNode, BTreeNode, TreeState } from './verdict';

const node = (id: string, value: number, left: BinaryNode | null = null, right: BinaryNode | null = null): BinaryNode => ({
	id,
	value,
	color: 'black',
	left,
	right,
});

const bnode = (id: string, keys: number[], children: BTreeNode[] = []): BTreeNode => ({ id, keys, children });

describe('binary layout', () => {
	it('places a smaller key left of a larger one by in-order rank', () => {
		const state: TreeState = { kind: 'bst', root: node('r', 50, node('l', 30), node('rr', 70)) };
		const laid = layout(state);
		const x = (id: string) => laid.nodes.find((n) => n.id === id)!.x;
		expect(x('l')).toBeLessThan(x('r'));
		expect(x('r')).toBeLessThan(x('rr'));
		expect(laid.columns).toBe(3);
		expect(laid.levels).toBe(2);
	});

	it('draws an edge from a parent to each child', () => {
		const state: TreeState = { kind: 'bst', root: node('r', 50, node('l', 30), node('rr', 70)) };
		const laid = layout(state);
		expect(laid.edges).toContainEqual({ from: 'r', to: 'l' });
		expect(laid.edges).toContainEqual({ from: 'r', to: 'rr' });
	});

	it('reports the balance factor at each node', () => {
		const state: TreeState = { kind: 'avl', root: node('r', 2, node('l', 1), null) };
		const laid = layout(state);
		expect(laid.nodes.find((n) => n.id === 'r')!.balance).toBe(1);
	});

	it('has one column for a single node', () => {
		const state: TreeState = { kind: 'bst', root: node('r', 50) };
		const laid = layout(state);
		expect(laid.columns).toBe(1);
		expect(laid.levels).toBe(1);
	});
});

describe('B-tree layout', () => {
	it('reads the leaves left to right and centres a parent over its children', () => {
		const state: TreeState = {
			kind: 'btree',
			root: bnode('root', [20], [bnode('a', [10]), bnode('b', [30])]),
		};
		const laid = layout(state);
		const at = (id: string) => laid.nodes.find((n) => n.id === id)!;
		expect(at('a').x).toBe(0);
		expect(at('b').x).toBe(1);
		expect(at('root').x).toBe(0.5);
		expect(at('root').y).toBe(0);
		expect(at('a').y).toBe(1);
		expect(laid.columns).toBe(2);
		expect(laid.levels).toBe(2);
	});

	it('keeps a node keys for the renderer', () => {
		const state: TreeState = { kind: 'btree', root: bnode('root', [20, 40], []) };
		const laid = layout(state);
		expect(laid.nodes[0]!.keys).toEqual([20, 40]);
		expect(laid.nodes[0]!.leaf).toBe(true);
	});
});
