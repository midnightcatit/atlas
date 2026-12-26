/**
 * The five pathfinder steppers, as pure generators. Each takes a graph and a
 * start vertex and returns the ordered frames of its run: the vertex being
 * worked on, the frontier (a queue, a stack, or a priority queue), the visited
 * set, the running distances or keys, and the edges on the tree built so far.
 * Nothing here touches the DOM, so a run is cheap to unit test and the animation
 * a reader sees is only a rendering of the frames. This is the same shape as the
 * sorting steppers: the picture is a view of a tested pure function.
 *
 * The five are the ones the data-structures module teaches: breadth-first and
 * depth-first search, a topological order, Dijkstra's shortest path, and a
 * minimum spanning tree. Breadth-first and Dijkstra share one loop (a frontier
 * that pops the smallest); the difference is the queue versus the heap.
 */
import { edgeKey, neighbours, weightOf, type Edge, type GraphSpec, type GraphState, type VertexState } from './model';

/** One frame of a run: the state to draw, the frontier, and the counters. */
export interface GraphStep {
	title: string;
	detail: string;
	/** The vertex being worked on now, or null. */
	current: string | null;
	/** Vertices waiting: the queue, the stack, or the priority queue. */
	frontier: string[];
	/** Vertices settled, in the order they were settled. */
	visited: string[];
	/** A badge per vertex: a distance, a key, or an incoming-edge count. */
	labels: Record<string, string>;
	/** Edge keys on the tree or order built so far. */
	chosen: string[];
	/** Edge keys being considered now. */
	active: string[];
	/** The order vertices were settled, for the readout. */
	order: string[];
	/** A settled sentence, or null while the run is still going. */
	result: string | null;
}

function key(spec: GraphSpec, from: string, to: string): string {
	return edgeKey(spec, from, to);
}

/** A small min-heap keyed by priority, with insertion order breaking ties so a
 *  run is deterministic. Pure: it holds only its own array. */
class MinHeap {
	private items: { id: string; priority: number; seq: number }[] = [];
	private counter = 0;

	get size(): number {
		return this.items.length;
	}

	push(id: string, priority: number): void {
		this.items.push({ id, priority, seq: this.counter++ });
		let i = this.items.length - 1;
		while (i > 0) {
			const parent = (i - 1) >> 1;
			if (this.before(i, parent)) {
				this.swap(i, parent);
				i = parent;
			} else break;
		}
	}

	pop(): { id: string; priority: number } | null {
		if (this.items.length === 0) return null;
		const top = this.items[0]!;
		const last = this.items.pop()!;
		if (this.items.length) {
			this.items[0] = last;
			let i = 0;
			const n = this.items.length;
			while (true) {
				const l = 2 * i + 1;
				const r = 2 * i + 2;
				let best = i;
				if (l < n && this.before(l, best)) best = l;
				if (r < n && this.before(r, best)) best = r;
				if (best === i) break;
				this.swap(i, best);
				i = best;
			}
		}
		return { id: top.id, priority: top.priority };
	}

	private before(a: number, b: number): boolean {
		const x = this.items[a]!;
		const y = this.items[b]!;
		return x.priority < y.priority || (x.priority === y.priority && x.seq < y.seq);
	}

	private swap(a: number, b: number): void {
		[this.items[a], this.items[b]] = [this.items[b]!, this.items[a]!];
	}
}

/** True when `id` is a vertex of the graph. */
function isVertex(state: GraphState, id: string): boolean {
	return state.vertices.includes(id);
}

/** The unreached vertices after a run, for the closing sentence. */
function unreached(state: GraphState, seen: Set<string>): string {
	const missing = state.vertices.filter((v) => !seen.has(v));
	if (missing.length === 0) return '';
	return ` ${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} not reachable from here.`;
}

// ---------------------------------------------------------------------------
// Breadth-first search: a queue, so everything one edge away is settled first.
// ---------------------------------------------------------------------------

export function bfs(spec: GraphSpec, state: GraphState, start: string): GraphStep[] {
	if (!isVertex(state, start)) return [];
	const steps: GraphStep[] = [];
	const seen = new Set<string>([start]);
	const distance = new Map<string, number>([[start, 0]]);
	const queue: string[] = [start];
	const order: string[] = [];
	const chosen: string[] = [];

	const labels = (): Record<string, string> => Object.fromEntries([...distance].map(([v, d]) => [v, String(d)]));

	steps.push({
		title: `Put ${start} on the queue`,
		detail: `${start} is the start, so it is first in line at distance 0.`,
		current: start,
		frontier: [...queue],
		visited: [],
		labels: labels(),
		chosen: [...chosen],
		active: [],
		order: [...order],
		result: null,
	});

	while (queue.length) {
		const u = queue.shift() as string;
		order.push(u);
		steps.push({
			title: `Take ${u} off the queue`,
			detail: `${u} is at the front, so it is settled now. Its neighbours are one edge further.`,
			current: u,
			frontier: [...queue],
			visited: [...order],
			labels: labels(),
			chosen: [...chosen],
			active: [],
			order: [...order],
			result: null,
		});
		for (const v of neighbours(state, spec, u)) {
			if (seen.has(v)) continue;
			seen.add(v);
			distance.set(v, (distance.get(u) ?? 0) + 1);
			queue.push(v);
			const edge = key(spec, u, v);
			chosen.push(edge);
			steps.push({
				title: `Reach ${v} through ${u}`,
				detail: `${v} is one edge past ${u}, so it is at distance ${distance.get(v)} and joins the back of the queue.`,
				current: u,
				frontier: [...queue],
				visited: [...order],
				labels: labels(),
				chosen: [...chosen],
				active: [edge],
				order: [...order],
				result: null,
			});
		}
	}

	steps.push({
		title: 'The queue is empty',
		detail: `Every vertex within reach is settled, in the order ${order.join(', ')}.`,
		current: null,
		frontier: [],
		visited: [...order],
		labels: labels(),
		chosen: [...chosen],
		active: [],
		order: [...order],
		result: `Breadth-first settled ${order.length} of ${state.vertices.length} vertices: ${order.join(', ')}.${unreached(state, seen)}`,
	});
	return steps;
}

// ---------------------------------------------------------------------------
// Depth-first search: a stack, so one branch is followed to its end.
// ---------------------------------------------------------------------------

export function dfs(spec: GraphSpec, state: GraphState, start: string): GraphStep[] {
	if (!isVertex(state, start)) return [];
	const steps: GraphStep[] = [];
	const seen = new Set<string>();
	const order: string[] = [];
	const chosen: string[] = [];
	const path: string[] = [];

	const emit = (title: string, detail: string, current: string | null, active: string[] = []): void => {
		steps.push({
			title,
			detail,
			current,
			frontier: [...path],
			visited: [...order],
			labels: {},
			chosen: [...chosen],
			active: [...active],
			order: [...order],
			result: null,
		});
	};

	const visit = (u: string): void => {
		seen.add(u);
		order.push(u);
		path.push(u);
		emit(`Visit ${u}`, `${u} is reached, so the walk goes as deep as it can from here before it backs up.`, u);
		for (const v of neighbours(state, spec, u)) {
			if (!seen.has(v)) {
				const edge = key(spec, u, v);
				chosen.push(edge);
				emit(`Descend to ${v}`, `${v} is a neighbour of ${u} that has not been seen, so the walk goes deeper.`, u, [edge]);
				visit(v);
			} else {
				emit(`Skip ${v}`, `${v} has already been seen, so this edge is not followed again.`, u, [key(spec, u, v)]);
			}
		}
		path.pop();
		emit(`Back up from ${u}`, `${u} has no unvisited neighbour left, so the walk returns to the vertex it came from.`, path[path.length - 1] ?? null);
	};

	visit(start);

	steps.push({
		title: 'The stack is empty',
		detail: `Every vertex within reach is settled, in the order ${order.join(', ')}.`,
		current: null,
		frontier: [],
		visited: [...order],
		labels: {},
		chosen: [...chosen],
		active: [],
		order: [...order],
		result: `Depth-first settled ${order.length} of ${state.vertices.length} vertices: ${order.join(', ')}.${unreached(state, seen)}`,
	});
	return steps;
}

// ---------------------------------------------------------------------------
// Topological sort: Kahn's algorithm, taking a vertex with no incoming edge left.
// ---------------------------------------------------------------------------

export function topological(spec: GraphSpec, state: GraphState): GraphStep[] {
	if (!spec.directed) {
		return [
			{
				title: 'No order for an undirected graph',
				detail: 'A topological order needs arrows, so it only applies to a directed graph.',
				current: null,
				frontier: [],
				visited: [],
				labels: {},
				chosen: [],
				active: [],
				order: [],
				result: 'No topological order exists for an undirected graph.',
			},
		];
	}

	const indegree = new Map<string, number>(state.vertices.map((v) => [v, 0]));
	const out = new Map<string, string[]>(state.vertices.map((v) => [v, []]));
	for (const e of state.edges) {
		if (e.from === e.to) continue;
		out.get(e.from)?.push(e.to);
		indegree.set(e.to, (indegree.get(e.to) ?? 0) + 1);
	}

	const ready = state.vertices.filter((v) => (indegree.get(v) ?? 0) === 0);
	const order: string[] = [];
	const chosen: string[] = [];
	const steps: GraphStep[] = [];

	const labels = (): Record<string, string> => Object.fromEntries(state.vertices.map((v) => [v, String(indegree.get(v) ?? 0)]));

	steps.push({
		title: 'Count the incoming edges',
		detail: `Each vertex shows how many arrows still point at it. The ones with none are ready to come first.`,
		current: null,
		frontier: [...ready],
		visited: [],
		labels: labels(),
		chosen: [],
		active: [],
		order: [],
		result: null,
	});

	while (ready.length) {
		const u = ready.shift() as string;
		order.push(u);
		steps.push({
			title: `Take ${u} next`,
			detail: `${u} has no incoming edge left, so it can sit at position ${order.length} in the order.`,
			current: u,
			frontier: [...ready],
			visited: [...order],
			labels: labels(),
			chosen: [...chosen],
			active: [],
			order: [...order],
			result: null,
		});
		for (const v of out.get(u) ?? []) {
			const d = (indegree.get(v) ?? 0) - 1;
			indegree.set(v, d);
			const edge = key(spec, u, v);
			chosen.push(edge);
			if (d === 0) ready.push(v);
			steps.push({
				title: `Drop ${v} to ${d}`,
				detail: d === 0 ? `With ${u} placed, ${v} has no incoming edge left, so it joins the ready set.` : `${v} still waits on ${d} incoming ${d === 1 ? 'edge' : 'edges'}.`,
				current: u,
				frontier: [...ready],
				visited: [...order],
				labels: labels(),
				chosen: [...chosen],
				active: [edge],
				order: [...order],
				result: null,
			});
		}
	}

	if (order.length !== state.vertices.length) {
		const stuck = state.vertices.filter((v) => !order.includes(v));
		steps.push({
			title: 'A cycle stops the order',
			detail: `${stuck.join(' and ')} still point at each other, so no vertex can come next.`,
			current: null,
			frontier: [],
			visited: [...order],
			labels: labels(),
			chosen: [...chosen],
			active: [],
			order: [...order],
			result: 'No topological order exists: the graph has a cycle.',
		});
		return steps;
	}

	steps.push({
		title: 'Every vertex is placed',
		detail: `The order respects every arrow: each vertex sits after the ones that point at it.`,
		current: null,
		frontier: [],
		visited: [...order],
		labels: labels(),
		chosen: [...chosen],
		active: [],
		order: [...order],
		result: `Topological order: ${order.join(', ')}.`,
	});
	return steps;
}

// ---------------------------------------------------------------------------
// Dijkstra's shortest path: a priority queue pops the closest unsettled vertex.
// ---------------------------------------------------------------------------

export function dijkstra(spec: GraphSpec, state: GraphState, start: string): GraphStep[] {
	if (!isVertex(state, start)) return [];
	const steps: GraphStep[] = [];
	const dist = new Map<string, number>([[start, 0]]);
	const parentEdge = new Map<string, string>();
	const settled = new Set<string>();
	const order: string[] = [];
	const heap = new MinHeap();
	heap.push(start, 0);

	const labels = (): Record<string, string> => {
		const out: Record<string, string> = {};
		for (const [v, d] of dist) out[v] = Number.isFinite(d) ? String(d) : 'inf';
		return out;
	};
	const frontier = (): string[] => {
		const ids = new Set<string>();
		for (const v of state.vertices) if (!settled.has(v) && dist.has(v) && Number.isFinite(dist.get(v)!)) ids.add(v);
		return [...ids].sort((a, b) => (dist.get(a) ?? 0) - (dist.get(b) ?? 0));
	};
	const chosenEdges = (): string[] => [...parentEdge.values()];

	steps.push({
		title: `Start at ${start}`,
		detail: `${start} is at distance 0. Every other vertex starts out of reach until an edge relaxes it.`,
		current: start,
		frontier: [start],
		visited: [],
		labels: labels(),
		chosen: [],
		active: [],
		order: [],
		result: null,
	});

	while (heap.size) {
		const top = heap.pop()!;
		const u = top.id;
		if (settled.has(u)) continue;
		settled.add(u);
		order.push(u);
		steps.push({
			title: `Settle ${u} at ${dist.get(u)}`,
			detail: `${u} is the closest vertex not yet settled, so its distance is final.`,
			current: u,
			frontier: frontier(),
			visited: [...order],
			labels: labels(),
			chosen: chosenEdges(),
			active: [],
			order: [...order],
			result: null,
		});
		for (const v of neighbours(state, spec, u)) {
			if (settled.has(v)) continue;
			const w = weightOf(spec, findEdgeBetween(state, spec, u, v));
			const candidate = (dist.get(u) ?? 0) + w;
			const edge = key(spec, u, v);
			const previous = dist.get(v);
			if (candidate < (previous ?? Infinity)) {
				dist.set(v, candidate);
				parentEdge.set(v, edge);
				heap.push(v, candidate);
				steps.push({
					title: `Relax ${v} to ${candidate}`,
					detail: `${u} plus this edge costs ${candidate}, less than the ${previous === undefined ? 'infinite' : previous} route found before, so ${v} takes this path.`,
					current: u,
					frontier: frontier(),
					visited: [...order],
					labels: labels(),
					chosen: chosenEdges(),
					active: [edge],
					order: [...order],
					result: null,
				});
			} else {
				steps.push({
					title: `Keep ${v} at ${dist.get(v)}`,
					detail: `Through ${u} the route to ${v} would cost ${candidate}, no better than ${dist.get(v)}, so it is left as it is.`,
					current: u,
					frontier: frontier(),
					visited: [...order],
					labels: labels(),
					chosen: chosenEdges(),
					active: [edge],
					order: [...order],
					result: null,
				});
			}
		}
	}

	const reached = state.vertices.filter((v) => dist.has(v));
	const summary = reached.map((v) => `${v} ${dist.get(v)}`).join(', ');
	steps.push({
		title: 'Every reachable vertex is settled',
		detail: `The shortest distance from ${start} to each vertex is final.`,
		current: null,
		frontier: [],
		visited: [...order],
		labels: labels(),
		chosen: chosenEdges(),
		active: [],
		order: [...order],
		result: `Shortest distances from ${start}: ${summary}.${unreached(state, new Set(reached))}`,
	});
	return steps;
}

/** The edge between two vertices, or a weight-1 stand-in for an unweighted graph. */
function findEdgeBetween(state: GraphState, spec: GraphSpec, from: string, to: string): Edge {
	const found = state.edges.find((e) => edgeKey(spec, e.from, e.to) === edgeKey(spec, from, to));
	return found ?? { from, to, weight: 1 };
}

// ---------------------------------------------------------------------------
// Minimum spanning tree: Prim's algorithm, growing one tree from a start vertex.
// ---------------------------------------------------------------------------

export function minimumSpanningTree(spec: GraphSpec, state: GraphState, start: string): GraphStep[] {
	if (!isVertex(state, start)) return [];
	const steps: GraphStep[] = [];
	const cheapest = new Map<string, number>([[start, 0]]);
	const parentEdge = new Map<string, string>();
	const inTree = new Set<string>();
	const order: string[] = [];
	const treeEdges: string[] = [];
	const heap = new MinHeap();
	heap.push(start, 0);

	const labels = (): Record<string, string> => {
		const out: Record<string, string> = {};
		for (const [v, k] of cheapest) if (!inTree.has(v)) out[v] = String(k);
		return out;
	};
	const frontier = (): string[] =>
		[...state.vertices.filter((v) => !inTree.has(v) && cheapest.has(v))].sort((a, b) => (cheapest.get(a) ?? 0) - (cheapest.get(b) ?? 0));

	steps.push({
		title: `Start the tree at ${start}`,
		detail: `The tree begins with ${start} alone. Every other vertex waits for the cheapest edge that reaches it.`,
		current: start,
		frontier: [start],
		visited: [],
		labels: labels(),
		chosen: [],
		active: [],
		order: [],
		result: null,
	});

	while (heap.size) {
		const top = heap.pop()!;
		const u = top.id;
		if (inTree.has(u)) continue;
		inTree.add(u);
		order.push(u);
		const connecting = parentEdge.get(u);
		if (connecting) treeEdges.push(connecting);
		steps.push({
			title: `Add ${u} to the tree`,
			detail: connecting
				? `${u} joins by the cheapest edge that reaches it, at weight ${cheapest.get(u)}.`
				: `${u} is the root of the tree.`,
			current: u,
			frontier: frontier(),
			visited: [...order],
			labels: labels(),
			chosen: [...treeEdges],
			active: connecting ? [connecting] : [],
			order: [...order],
			result: null,
		});
		for (const v of neighbours(state, spec, u)) {
			if (inTree.has(v)) continue;
			const w = weightOf(spec, findEdgeBetween(state, spec, u, v));
			const edge = key(spec, u, v);
			if (w < (cheapest.get(v) ?? Infinity)) {
				cheapest.set(v, w);
				parentEdge.set(v, edge);
				heap.push(v, w);
				steps.push({
					title: `Cheapest edge to ${v} is ${w}`,
					detail: `The edge from ${u} reaches ${v} at weight ${w}, cheaper than any seen before, so it is remembered.`,
					current: u,
					frontier: frontier(),
					visited: [...order],
					labels: labels(),
					chosen: [...treeEdges],
					active: [edge],
					order: [...order],
					result: null,
				});
			}
		}
	}

	const total = [...treeEdges].reduce((sum, edgeKeyValue) => {
		const e = state.edges.find((x) => edgeKey(spec, x.from, x.to) === edgeKeyValue);
		return sum + (e ? weightOf(spec, e) : 0);
	}, 0);
	const spanning = order.length === state.vertices.length;
	steps.push({
		title: 'The tree is complete',
		detail: `Every vertex is joined by the cheapest set of edges, and the tree has ${treeEdges.length} ${treeEdges.length === 1 ? 'edge' : 'edges'}.`,
		current: null,
		frontier: [],
		visited: [...order],
		labels: labels(),
		chosen: [...treeEdges],
		active: [],
		order: [...order],
		result: spanning
			? `Minimum spanning tree: ${treeEdges.length} edges, total weight ${total}.`
			: `The tree reaches ${order.length} of ${state.vertices.length} vertices at total weight ${total}; the rest are not connected.`,
	});
	return steps;
}

/** The steppers the pathfinder offers, keyed by their id. */
export type AlgorithmId = 'bfs' | 'dfs' | 'topological' | 'dijkstra' | 'mst';

export const ALGORITHMS: Record<AlgorithmId, (spec: GraphSpec, state: GraphState, start: string) => GraphStep[]> = {
	bfs,
	dfs,
	topological,
	dijkstra,
	mst: minimumSpanningTree,
};

/** True when an algorithm needs a start vertex to run. */
export function needsStart(id: AlgorithmId): boolean {
	return id !== 'topological';
}

/**
 * The drawing state of every vertex in a frame. The vertex being worked on wins,
 * then a settled one, then one waiting in the frontier; anything else is idle.
 * Pure, so the canvas colouring is testable without a canvas.
 */
export function vertexStates(step: GraphStep): Record<string, VertexState> {
	const out: Record<string, VertexState> = {};
	const visited = new Set(step.visited);
	const frontier = new Set(step.frontier);
	const ids = new Set([...step.visited, ...step.frontier, ...step.order, ...(step.current ? [step.current] : [])]);
	for (const id of ids) {
		if (id === step.current) out[id] = 'current';
		else if (visited.has(id)) out[id] = 'visited';
		else if (frontier.has(id)) out[id] = 'frontier';
		else out[id] = 'idle';
	}
	return out;
}
