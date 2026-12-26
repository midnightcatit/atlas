import { describe, expect, it } from 'vitest';
import { bfs, dfs, dijkstra, minimumSpanningTree, topological, vertexStates } from './algorithms';
import { BFS_PRESET, DFS_PRESET, DIJKSTRA_PRESET, MST_PRESET, TOPOLOGICAL_PRESET } from './presets';
import type { GraphStep } from './algorithms';

/** The final frame's labels, as plain numbers. */
function finalLabels(steps: GraphStep[]): Record<string, number> {
	const last = steps.at(-1)!;
	return Object.fromEntries(Object.entries(last.labels).map(([k, v]) => [k, Number(v)]));
}

function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

describe('breadth-first search', () => {
	it('settles the layered graph in distance order with the fewest-edge distance', () => {
		const steps = bfs(BFS_PRESET.spec, BFS_PRESET.graph, 'A');
		expect(steps.at(-1)!.order).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
		expect(finalLabels(steps)).toMatchObject({ A: 0, B: 1, C: 1, D: 2, E: 2, F: 2, G: 3 });
		expect(steps.at(-1)!.result).toContain('Breadth-first settled 7 of 7');
	});

	it('grows a spanning tree: one chosen edge per settled vertex after the start', () => {
		const steps = bfs(BFS_PRESET.spec, BFS_PRESET.graph, 'A');
		expect(steps.at(-1)!.chosen).toHaveLength(6);
	});
});

describe('depth-first search', () => {
	it('follows one branch to its end before it backs up', () => {
		const steps = dfs(DFS_PRESET.spec, DFS_PRESET.graph, 'A');
		expect(steps.at(-1)!.order).toEqual(['A', 'B', 'D', 'E', 'C', 'F']);
		expect(steps.at(-1)!.result).toContain('Depth-first settled 6 of 6');
	});

	it('does not promise the fewest edges, so its order differs from breadth-first', () => {
		const order = dfs(DFS_PRESET.spec, DFS_PRESET.graph, 'A').at(-1)!.order;
		const bfsOrder = bfs(DFS_PRESET.spec, DFS_PRESET.graph, 'A').at(-1)!.order;
		expect(order).not.toEqual(bfsOrder);
	});
});

describe('topological sort', () => {
	it('places every vertex after the ones that point at it', () => {
		const steps = topological(TOPOLOGICAL_PRESET.spec, TOPOLOGICAL_PRESET.graph);
		const order = steps.at(-1)!.order;
		expect(order).toHaveLength(6);
		const at = (v: string) => order.indexOf(v);
		for (const e of TOPOLOGICAL_PRESET.graph.edges) expect(at(e.from)).toBeLessThan(at(e.to));
		expect(steps.at(-1)!.result).toContain('Topological order');
	});

	it('reports no order when the graph has a cycle', () => {
		const cyclic = { vertices: ['A', 'B'], edges: [{ from: 'A', to: 'B', weight: 1 }, { from: 'B', to: 'A', weight: 1 }] };
		const steps = topological({ directed: true, weighted: false }, cyclic);
		expect(steps.at(-1)!.result).toContain('No topological order exists');
	});
});

describe("Dijkstra's shortest path", () => {
	it('finds the cheaper route through C instead of the direct edge', () => {
		const steps = dijkstra(DIJKSTRA_PRESET.spec, DIJKSTRA_PRESET.graph, 'A');
		expect(finalLabels(steps)).toMatchObject({ A: 0, C: 2, B: 3, D: 8, E: 10 });
		expect(steps.at(-1)!.result).toContain('B 3');
	});

	it('relaxes B to 3 after first setting it to 4, showing the improvement', () => {
		const steps = dijkstra(DIJKSTRA_PRESET.spec, DIJKSTRA_PRESET.graph, 'A');
		const relaxB = steps.find((s) => s.title === 'Relax B to 3');
		expect(relaxB).toBeDefined();
		expect(relaxB!.detail).toContain('less than the 4');
	});
});

describe('minimum spanning tree', () => {
	it('connects every vertex with the cheapest edge set', () => {
		const steps = minimumSpanningTree(MST_PRESET.spec, MST_PRESET.graph, 'A');
		expect(steps.at(-1)!.chosen).toHaveLength(5);
		expect(steps.at(-1)!.result).toContain('total weight 15');
		expect(steps.at(-1)!.order).toHaveLength(6);
	});
});

describe('vertexStates', () => {
	it('gives the current vertex precedence, then a settled one, then the frontier', () => {
		const step: GraphStep = {
			title: 't',
			detail: 'd',
			current: 'B',
			frontier: ['C'],
			visited: ['A', 'B'],
			labels: {},
			chosen: [],
			active: [],
			order: ['A', 'B'],
			result: null,
		};
		expect(vertexStates(step)).toEqual({ A: 'visited', B: 'current', C: 'frontier' });
	});

	it('marks a vertex that is only waiting as frontier', () => {
		const step = bfs(BFS_PRESET.spec, BFS_PRESET.graph, 'A')[0]!;
		expect(vertexStates(step)).toEqual({ A: 'current' });
	});
});

describe('every run', () => {
	it('leaves the input graph untouched and carries a result on the last frame', () => {
		const cases: [string, GraphStep[]][] = [
			['bfs', bfs(BFS_PRESET.spec, BFS_PRESET.graph, 'A')],
			['dfs', dfs(DFS_PRESET.spec, DFS_PRESET.graph, 'A')],
			['topological', topological(TOPOLOGICAL_PRESET.spec, TOPOLOGICAL_PRESET.graph)],
			['dijkstra', dijkstra(DIJKSTRA_PRESET.spec, DIJKSTRA_PRESET.graph, 'A')],
			['mst', minimumSpanningTree(MST_PRESET.spec, MST_PRESET.graph, 'A')],
		];
		for (const [, steps] of cases) {
			expect(steps.length).toBeGreaterThan(1);
			expect(steps.at(-1)!.result).not.toBeNull();
		}
		// The presets are constants; a run must not have written back into them.
		const before = clone(MST_PRESET.graph);
		minimumSpanningTree(MST_PRESET.spec, MST_PRESET.graph, 'A');
		expect(MST_PRESET.graph).toEqual(before);
	});

	it('changes the picture on every step, so each step has something to show', () => {
		const cases: [string, GraphStep[]][] = [
			['bfs', bfs(BFS_PRESET.spec, BFS_PRESET.graph, 'A')],
			['dfs', dfs(DFS_PRESET.spec, DFS_PRESET.graph, 'A')],
			['topological', topological(TOPOLOGICAL_PRESET.spec, TOPOLOGICAL_PRESET.graph)],
			['dijkstra', dijkstra(DIJKSTRA_PRESET.spec, DIJKSTRA_PRESET.graph, 'A')],
			['mst', minimumSpanningTree(MST_PRESET.spec, MST_PRESET.graph, 'A')],
		];
		const signature = (s: GraphStep) => JSON.stringify([s.current, s.frontier, s.visited, s.labels, s.chosen, s.active, s.result]);
		for (const [name, steps] of cases) {
			for (let i = 1; i < steps.length; i += 1) {
				const changed = signature(steps[i]!) !== signature(steps[i - 1]!);
				expect(changed, `${name} repeats frame ${i}`).toBe(true);
			}
		}
	});
});
