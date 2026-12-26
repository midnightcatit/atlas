import { describe, expect, it } from 'vitest';
import { playFrames, traverseReport, verdict } from './verdict';
import type { GraphSpec, GraphState } from './model';

const undirected: GraphSpec = { directed: false, weighted: false };
const weighted: GraphSpec = { directed: false, weighted: true };
const directed: GraphSpec = { directed: true, weighted: false };

function state(vertices: string[], edges: [string, string][]): GraphState {
	return { vertices, edges: edges.map(([from, to]) => ({ from, to, weight: 1 })) };
}

describe('verdict: addVertex', () => {
	it('accepts a fresh name at constant cost', () => {
		const v = verdict(undirected, state(['A'], []), { kind: 'addVertex' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});

	it('rejects a name that is already here', () => {
		const v = verdict(undirected, state(['A'], []), { kind: 'addVertex', vertex: 'A' });
		expect(v.valid).toBe(false);
		expect(v.cost).toBe('not possible');
	});
});

describe('verdict: addEdge', () => {
	it('rejects a self-loop, a duplicate, and a missing endpoint', () => {
		const s = state(['A', 'B'], [['A', 'B']]);
		expect(verdict(undirected, s, { kind: 'addEdge', from: 'A', to: 'A' }).valid).toBe(false);
		expect(verdict(undirected, s, { kind: 'addEdge', from: 'B', to: 'A' }).valid).toBe(false);
		expect(verdict(undirected, s, { kind: 'addEdge', from: 'A', to: 'Z' }).valid).toBe(false);
	});

	it('accepts a new edge at constant cost', () => {
		const v = verdict(undirected, state(['A', 'B'], []), { kind: 'addEdge', from: 'A', to: 'B' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(1)');
	});
});

describe('verdict: removeVertex', () => {
	it('reports the incident edge count as the cost', () => {
		const s = state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']]);
		const v = verdict(undirected, s, { kind: 'removeVertex', vertex: 'B' });
		expect(v.valid).toBe(true);
		expect(v.cost).toBe('O(degree)');
		expect(v.why).toContain('2 incident edges');
	});

	it('rejects a vertex that is not here', () => {
		expect(verdict(undirected, state(['A'], []), { kind: 'removeVertex', vertex: 'Z' }).valid).toBe(false);
	});
});

describe('verdict: setWeight', () => {
	it('rejects a weight on an unweighted graph', () => {
		const s = state(['A', 'B'], [['A', 'B']]);
		expect(verdict(undirected, s, { kind: 'setWeight', from: 'A', to: 'B', weight: 3 }).valid).toBe(false);
		expect(verdict(weighted, s, { kind: 'setWeight', from: 'A', to: 'B', weight: 3 }).valid).toBe(true);
	});
});

describe('traverseReport', () => {
	it('names the cut-off vertices when the graph is not connected', () => {
		const s = state(['A', 'B', 'C', 'D'], [['A', 'B']]);
		const text = traverseReport(undirected, s);
		expect(text).toContain('reaches 2 of 4');
		expect(text).toContain('C and D are cut off');
	});

	it('reports full reach for a connected undirected graph', () => {
		const s = state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']]);
		expect(traverseReport(undirected, s)).toContain('reaches all 3');
	});

	it('distinguishes weak from strong reach in a directed graph', () => {
		const chain = state(['A', 'B'], [['A', 'B']]);
		expect(traverseReport(directed, chain)).toContain('not every vertex can reach every other');
		const loop = state(['A', 'B'], [['A', 'B'], ['B', 'A']]);
		expect(traverseReport(directed, loop)).toContain('Every vertex can reach every other');
	});

	it('says there is nothing to traverse for an empty graph', () => {
		expect(traverseReport(undirected, state([], []))).toContain('nothing to traverse');
	});
});

describe('playFrames', () => {
	it('leaves the graph unchanged for an impossible operation and carries on', () => {
		const s = state(['A', 'B'], [['A', 'B']]);
		const frames = playFrames(undirected, s, [
			{ kind: 'addEdge', from: 'A', to: 'B' },
			{ kind: 'addVertex', vertex: 'C' },
		]);
		expect(frames[0]!.verdict.valid).toBe(false);
		expect(frames[0]!.state.edges).toHaveLength(1);
		expect(frames[1]!.state.vertices).toEqual(['A', 'B', 'C']);
	});
});
