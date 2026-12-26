import { describe, expect, it } from 'vitest';
import { operationSteps } from './operations';
import { applyOperation, edgeKey, type GraphSpec, type GraphState, type Operation } from './model';

const undirected: GraphSpec = { directed: false, weighted: false };
const weighted: GraphSpec = { directed: false, weighted: true };

function state(vertices: string[], edges: [string, string][]): GraphState {
	return { vertices, edges: edges.map(([from, to]) => ({ from, to, weight: 1 })) };
}

/** The last frame of an edit, which should be the committed state. */
function landsOn(spec: GraphSpec, before: GraphState, op: Operation) {
	const frames = operationSteps(spec, before, op);
	return frames.at(-1)!.state;
}

describe('operationSteps', () => {
	it('has no frames for an operation the verdict rejects', () => {
		const s = state(['A', 'B'], [['A', 'B']]);
		expect(operationSteps(undirected, s, { kind: 'addEdge', from: 'A', to: 'B' })).toEqual([]);
		expect(operationSteps(undirected, s, { kind: 'addEdge', from: 'A', to: 'A' })).toEqual([]);
	});

	it('places a new vertex in a single frame and rings it', () => {
		const frames = operationSteps(undirected, state(['A'], []), { kind: 'addVertex', vertex: 'B' });
		expect(frames).toHaveLength(1);
		expect(frames[0]!.state.vertices).toEqual(['A', 'B']);
		expect(frames[0]!.focus).toEqual(['B']);
	});

	it('draws an edge in, then settles it, and lands on the edge being present', () => {
		const before = state(['A', 'B'], []);
		const key = edgeKey(undirected, 'A', 'B');
		const frames = operationSteps(undirected, before, { kind: 'addEdge', from: 'A', to: 'B' });
		expect(frames).toHaveLength(2);
		expect(frames[0]!.active).toEqual([key]);
		expect(frames[1]!.chosen).toEqual([key]);
		expect(frames[1]!.state.edges).toHaveLength(1);
		expect(landsOn(undirected, before, { kind: 'addEdge', from: 'A', to: 'B' })).toEqual(
			applyOperation(undirected, before, { kind: 'addEdge', from: 'A', to: 'B' }),
		);
	});

	it('shows an edge once before it is removed', () => {
		const before = state(['A', 'B'], [['A', 'B']]);
		const frames = operationSteps(undirected, before, { kind: 'removeEdge', from: 'A', to: 'B' });
		expect(frames[0]!.state.edges).toHaveLength(1);
		expect(frames.at(-1)!.state.edges).toHaveLength(0);
	});

	it('takes a removed vertex incident edges off before the vertex itself', () => {
		const before = state(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']]);
		const frames = operationSteps(undirected, before, { kind: 'removeVertex', vertex: 'B' });
		// The middle frame keeps B but drops its two edges, so the loss is seen.
		const stripped = frames.find((f) => f.state.vertices.includes('B') && f.state.edges.length === 0);
		expect(stripped).toBeDefined();
		expect(frames.at(-1)!.state.vertices).toEqual(['A', 'C']);
	});

	it('rewrites a weight and lights the edge', () => {
		const before = state(['A', 'B'], [['A', 'B']]);
		const frames = operationSteps(weighted, before, { kind: 'setWeight', from: 'A', to: 'B', weight: 7 });
		expect(frames).toHaveLength(1);
		expect(frames[0]!.state.edges[0]!.weight).toBe(7);
		expect(frames[0]!.active).toEqual([edgeKey(weighted, 'A', 'B')]);
	});
});
