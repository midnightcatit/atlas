import { describe, expect, it } from 'vitest';
import {
	applyOperation,
	degree,
	describeGraph,
	edgeKey,
	hasCycle,
	isConnected,
	isStronglyConnected,
	neighbours,
	nextVertexLabel,
	reachableFrom,
	topologicalOrder,
	type GraphSpec,
	type GraphState,
} from './model';

const undirected: GraphSpec = { directed: false, weighted: false };
const directed: GraphSpec = { directed: true, weighted: false };

function state(vertices: string[], edges: [string, string][]): GraphState {
	return { vertices, edges: edges.map(([from, to]) => ({ from, to, weight: 1 })) };
}

describe('nextVertexLabel', () => {
	it('gives the first free letter, then falls back to V numbers', () => {
		expect(nextVertexLabel(state([], []))).toBe('A');
		expect(nextVertexLabel(state(['A', 'B'], []))).toBe('C');
		const letters = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
		expect(nextVertexLabel(state(letters, []))).toBe('V27');
	});
});

describe('edgeKey', () => {
	it('is ordered for an undirected graph and one-way for a directed one', () => {
		expect(edgeKey(undirected, 'B', 'A')).toBe(edgeKey(undirected, 'A', 'B'));
		expect(edgeKey(directed, 'B', 'A')).not.toBe(edgeKey(directed, 'A', 'B'));
	});
});

describe('applyOperation', () => {
	it('adds a vertex and never mutates the input', () => {
		const before = state(['A'], []);
		const after = applyOperation(undirected, before, { kind: 'addVertex' });
		expect(after.vertices).toEqual(['A', 'B']);
		expect(before.vertices).toEqual(['A']);
	});

	it('removes a vertex and every edge that touched it', () => {
		const before = state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']]);
		const after = applyOperation(undirected, before, { kind: 'removeVertex', vertex: 'B' });
		expect(after.vertices).toEqual(['A', 'C']);
		expect(after.edges).toEqual([]);
	});

	it('removes an undirected edge given either endpoint order', () => {
		const before = state(['A', 'B'], [['A', 'B']]);
		const after = applyOperation(undirected, before, { kind: 'removeEdge', from: 'B', to: 'A' });
		expect(after.edges).toEqual([]);
	});

	it('sets a weight and leaves the edges otherwise intact', () => {
		const before = state(['A', 'B'], [['A', 'B']]);
		const after = applyOperation(undirected, before, { kind: 'setWeight', from: 'A', to: 'B', weight: 7 });
		expect(after.edges[0]!.weight).toBe(7);
		expect(before.edges[0]!.weight).toBe(1);
	});

	it('ignores a self-loop and a duplicate edge, so a graph never doubles up', () => {
		const before = state(['A', 'B'], [['A', 'B']]);
		expect(applyOperation(undirected, before, { kind: 'addEdge', from: 'A', to: 'A' }).edges).toHaveLength(1);
		expect(applyOperation(undirected, before, { kind: 'addEdge', from: 'B', to: 'A' }).edges).toHaveLength(1);
	});
});

describe('neighbours and degree', () => {
	it('reads both directions when undirected and only the out-edges when directed', () => {
		const s = state(['A', 'B', 'C'], [['A', 'B'], ['C', 'A']]);
		expect(neighbours(s, undirected, 'A').sort()).toEqual(['B', 'C']);
		expect(neighbours(s, directed, 'A')).toEqual(['B']);
		expect(degree(s, undirected, 'A')).toBe(2);
		expect(degree(s, directed, 'A')).toBe(1);
	});
});

describe('reachability and connectivity', () => {
	it('reaches only the connected part', () => {
		const s = state(['A', 'B', 'C'], [['A', 'B']]);
		expect([...reachableFrom(s, undirected, 'A')].sort()).toEqual(['A', 'B']);
		expect(isConnected(s)).toBe(false);
		expect(isConnected(state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']]))).toBe(true);
	});

	it('separates weak from strong connectivity in a directed graph', () => {
		const chain = state(['A', 'B'], [['A', 'B']]);
		expect(isConnected(chain)).toBe(true);
		expect(isStronglyConnected(chain)).toBe(false);
		const loop = state(['A', 'B'], [['A', 'B'], ['B', 'A']]);
		expect(isStronglyConnected(loop)).toBe(true);
	});
});

describe('cycles', () => {
	it('finds a cycle in an undirected graph', () => {
		expect(hasCycle(state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C'], ['C', 'A']]), undirected)).toBe(true);
		expect(hasCycle(state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']]), undirected)).toBe(false);
	});

	it('finds a cycle in a directed graph, and not a two-way pair as a back edge', () => {
		expect(hasCycle(state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C'], ['C', 'A']]), directed)).toBe(true);
		expect(hasCycle(state(['A', 'B', 'C'], [['A', 'B'], ['A', 'C']]), directed)).toBe(false);
	});
});

describe('topologicalOrder', () => {
	it('orders a DAG so every edge points forward', () => {
		const s = state(['A', 'B', 'C', 'D'], [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D']]);
		const order = topologicalOrder(s, directed)!;
		const at = (v: string) => order.indexOf(v);
		for (const e of s.edges) expect(at(e.from)).toBeLessThan(at(e.to));
		expect(order).toHaveLength(4);
	});

	it('returns null for a cyclic graph and for an undirected one', () => {
		expect(topologicalOrder(state(['A', 'B'], [['A', 'B'], ['B', 'A']]), directed)).toBeNull();
		expect(topologicalOrder(state(['A', 'B'], [['A', 'B']]), undirected)).toBeNull();
	});
});

describe('describeGraph', () => {
	it('names the kind, the counts, and the neighbours', () => {
		const s = state(['A', 'B', 'C'], [['A', 'B']]);
		const text = describeGraph(s, undirected);
		expect(text).toContain('undirected, unweighted graph with 3 vertices and 1 edge');
		expect(text).toContain('C has no neighbours');
	});
});
