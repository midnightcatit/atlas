import { describe, expect, it } from 'vitest';
import { heapEdges, heapLayout, heapLevel } from './layout';

describe('heapLevel', () => {
	it('places each index at its depth', () => {
		expect(heapLevel(0)).toBe(0);
		expect(heapLevel(1)).toBe(1);
		expect(heapLevel(2)).toBe(1);
		expect(heapLevel(3)).toBe(2);
		expect(heapLevel(6)).toBe(2);
		expect(heapLevel(7)).toBe(3);
	});
});

describe('heapLayout', () => {
	it('centres the root and spreads each level across the width', () => {
		const nodes = heapLayout(7);
		expect(nodes).toHaveLength(7);
		expect(nodes[0]).toMatchObject({ level: 0, x: 0.5 });
		expect(nodes[1]).toMatchObject({ level: 1, x: 0.25 });
		expect(nodes[2]).toMatchObject({ level: 1, x: 0.75 });
		expect(nodes[3]).toMatchObject({ level: 2, x: 0.125 });
		expect(nodes[6]).toMatchObject({ level: 2, x: 0.875 });
	});

	it('puts every child below its parent', () => {
		const nodes = heapLayout(7);
		for (let i = 1; i < nodes.length; i++) {
			expect(nodes[i]!.y).toBeGreaterThan(nodes[0]!.y);
		}
	});

	it('has nothing to place for an empty heap', () => {
		expect(heapLayout(0)).toEqual([]);
	});
});

describe('heapEdges', () => {
	it('links every node to its parent', () => {
		expect(heapEdges(4)).toEqual([
			{ from: 0, to: 1 },
			{ from: 0, to: 2 },
			{ from: 1, to: 3 },
		]);
	});

	it('has no edges for a single node', () => {
		expect(heapEdges(1)).toEqual([]);
	});
});
