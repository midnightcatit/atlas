/**
 * The model behind the graph interactive: the pure types, the state transitions,
 * and the graph reasoning the builder and the pathfinder share. Nothing here
 * touches the DOM. An operation turns a graph into the next graph, and the
 * reasoning helpers (reachability, connectivity, a cycle test, a topological
 * order) answer the questions the verdict and the steppers ask. It is pure, so
 * the reasoning can be tested on its own, the way the structure and tree cores
 * are.
 *
 * A vertex is named by its id, and the id is what the reader sees: A, B, C. The
 * edges carry a weight whether or not the graph is weighted; the weight is only
 * read when the spec says so, which keeps the transitions simple.
 */

/** Whether the edges are one-way or two-way, and whether they carry a weight. */
export interface GraphSpec {
	directed: boolean;
	weighted: boolean;
}

/**
 * One edge. For an undirected graph the pair is unordered, so (A, B) and (B, A)
 * are the same edge; the endpoints are kept in the order the reader gave them.
 */
export interface Edge {
	from: string;
	to: string;
	weight: number;
}

/** The vertices, in the order they were added, and the edges between them. */
export interface GraphState {
	vertices: string[];
	edges: Edge[];
}

export type OperationKind = 'addVertex' | 'removeVertex' | 'addEdge' | 'removeEdge' | 'setWeight';

/**
 * How a vertex is drawn in one frame: untouched, waiting in the frontier, being
 * worked on now, or settled. The canvas reads it to colour the circle.
 */
export type VertexState = 'idle' | 'frontier' | 'current' | 'visited';

/** What the reader is trying to do to the graph. */
export interface Operation {
	kind: OperationKind;
	/** The vertex an add or a remove names. */
	vertex?: string;
	/** The endpoints an edge operation names. */
	from?: string;
	to?: string;
	/** The weight a setWeight names, or the weight an addEdge carries. */
	weight?: number;
}

/** A deep copy, so a caller can never mutate a state it was handed. */
export function cloneState(state: GraphState): GraphState {
	return {
		vertices: [...state.vertices],
		edges: state.edges.map((e) => ({ ...e })),
	};
}

/**
 * The identity of an edge, canonical for an undirected graph so (A, B) and
 * (B, A) share one key. The chosen and active sets on a frame are keyed this way.
 */
export function edgeKey(spec: GraphSpec, from: string, to: string): string {
	if (spec.directed) return `${from}->${to}`;
	return from < to ? `${from}-${to}` : `${to}-${from}`;
}

/** The edge between two vertices, or undefined when there is none. */
export function findEdge(state: GraphState, spec: GraphSpec, from: string, to: string): Edge | undefined {
	return state.edges.find((e) => edgeKey(spec, e.from, e.to) === edgeKey(spec, from, to));
}

/** True when an edge already joins the two vertices. */
export function hasEdge(state: GraphState, spec: GraphSpec, from: string, to: string): boolean {
	return findEdge(state, spec, from, to) !== undefined;
}

/** The weight on an edge, read only when the spec is weighted. */
export function weightOf(spec: GraphSpec, edge: Edge): number {
	return spec.weighted ? edge.weight : 1;
}

/**
 * The vertices reachable from `id` in one step: the out-neighbours of a directed
 * graph, or every neighbour of an undirected one.
 */
export function neighbours(state: GraphState, spec: GraphSpec, id: string): string[] {
	const out: string[] = [];
	for (const e of state.edges) {
		if (e.from === id) out.push(e.to);
		if (!spec.directed && e.to === id) out.push(e.from);
	}
	return out;
}

/** The number of edges touching a vertex. A self-loop is not allowed, so each
 *  incident edge counts once. */
export function degree(state: GraphState, spec: GraphSpec, id: string): number {
	let n = 0;
	for (const e of state.edges) {
		if (e.from === id) n += 1;
		if (!spec.directed && e.to === id) n += 1;
	}
	return n;
}

/** The next free vertex name: A, B, and so on, then V27 when the letters run out. */
export function nextVertexLabel(state: GraphState): string {
	const used = new Set(state.vertices);
	for (let i = 0; i < 26; i += 1) {
		const letter = String.fromCharCode(65 + i);
		if (!used.has(letter)) return letter;
	}
	let n = 27;
	while (used.has(`V${n}`)) n += 1;
	return `V${n}`;
}

/**
 * Apply an operation to a graph. An impossible operation (one the verdict
 * rejects) leaves the graph unchanged, so a caller can apply freely.
 */
export function applyOperation(spec: GraphSpec, state: GraphState, op: Operation): GraphState {
	const next = cloneState(state);

	if (op.kind === 'addVertex') {
		const label = op.vertex && op.vertex.trim() ? op.vertex.trim() : nextVertexLabel(state);
		if (!next.vertices.includes(label)) next.vertices.push(label);
		return next;
	}

	if (op.kind === 'removeVertex') {
		if (!op.vertex) return next;
		next.vertices = next.vertices.filter((v) => v !== op.vertex);
		next.edges = next.edges.filter((e) => e.from !== op.vertex && e.to !== op.vertex);
		return next;
	}

	if (op.kind === 'addEdge') {
		if (!op.from || !op.to || op.from === op.to) return next;
		if (findEdge(next, spec, op.from, op.to)) return next;
		const weight = op.weight === undefined || Number.isNaN(op.weight) ? 1 : op.weight;
		next.edges.push({ from: op.from, to: op.to, weight });
		return next;
	}

	if (op.kind === 'removeEdge') {
		if (!op.from || !op.to) return next;
		const key = edgeKey(spec, op.from, op.to);
		next.edges = next.edges.filter((e) => edgeKey(spec, e.from, e.to) !== key);
		return next;
	}

	// setWeight
	if (!op.from || !op.to) return next;
	const key = edgeKey(spec, op.from, op.to);
	const weight = op.weight === undefined || Number.isNaN(op.weight) ? 1 : op.weight;
	next.edges = next.edges.map((e) => (edgeKey(spec, e.from, e.to) === key ? { ...e, weight } : e));
	return next;
}

/** The vertices reachable from a start, following the spec's direction. */
export function reachableFrom(state: GraphState, spec: GraphSpec, start: string): Set<string> {
	const seen = new Set<string>([start]);
	const queue = [start];
	while (queue.length) {
		const id = queue.shift() as string;
		for (const nb of neighbours(state, spec, id)) {
			if (!seen.has(nb)) {
				seen.add(nb);
				queue.push(nb);
			}
		}
	}
	return seen;
}

/**
 * True when a single traversal touches every vertex, ignoring the direction of
 * the arrows. This is the plain "can a traverse reach everything" the builder
 * reports.
 */
export function isConnected(state: GraphState): boolean {
	if (state.vertices.length === 0) return true;
	const asUndirected: GraphSpec = { directed: false, weighted: false };
	const reached = reachableFrom(state, asUndirected, state.vertices[0]!);
	return reached.size === state.vertices.length;
}

/** True when every vertex can reach every other, which only a directed graph can be. */
export function isStronglyConnected(state: GraphState): boolean {
	if (state.vertices.length === 0) return true;
	const directed: GraphSpec = { directed: true, weighted: false };
	for (const v of state.vertices) {
		if (reachableFrom(state, directed, v).size !== state.vertices.length) return false;
	}
	return true;
}

/** True when the graph has a cycle, read with the spec's direction. */
export function hasCycle(state: GraphState, spec: GraphSpec): boolean {
	const adjacency = new Map<string, string[]>(state.vertices.map((v) => [v, []]));
	for (const e of state.edges) {
		if (e.from === e.to) continue;
		adjacency.get(e.from)?.push(e.to);
		if (!spec.directed) adjacency.get(e.to)?.push(e.from);
	}

	if (spec.directed) {
		// Colour DFS: a grey node reached again is a back edge, which is a cycle.
		const color = new Map<string, 0 | 1 | 2>();
		const visit = (id: string): boolean => {
			color.set(id, 1);
			for (const nb of adjacency.get(id) ?? []) {
				const c = color.get(nb) ?? 0;
				if (c === 1) return true;
				if (c === 0 && visit(nb)) return true;
			}
			color.set(id, 2);
			return false;
		};
		for (const v of state.vertices) {
			if ((color.get(v) ?? 0) === 0 && visit(v)) return true;
		}
		return false;
	}

	// Undirected: a visited neighbour that is not the node we came from closes a cycle.
	const seen = new Set<string>();
	const visit = (id: string, parent: string | null): boolean => {
		seen.add(id);
		for (const nb of adjacency.get(id) ?? []) {
			if (nb === parent) continue;
			if (seen.has(nb)) return true;
			if (visit(nb, id)) return true;
		}
		return false;
	};
	for (const v of state.vertices) {
		if (!seen.has(v) && visit(v, null)) return true;
	}
	return false;
}

/**
 * A topological order of a directed acyclic graph, or null when no order exists
 * (the graph is cyclic, or it is undirected). Kahn's algorithm: repeatedly take a
 * vertex with no incoming edge left, and remove its outgoing edges.
 */
export function topologicalOrder(state: GraphState, spec: GraphSpec): string[] | null {
	if (!spec.directed) return null;
	const indegree = new Map<string, number>(state.vertices.map((v) => [v, 0]));
	const adjacency = new Map<string, string[]>(state.vertices.map((v) => [v, []]));
	for (const e of state.edges) {
		if (e.from === e.to) continue;
		adjacency.get(e.from)?.push(e.to);
		indegree.set(e.to, (indegree.get(e.to) ?? 0) + 1);
	}
	const ready = state.vertices.filter((v) => (indegree.get(v) ?? 0) === 0);
	const order: string[] = [];
	while (ready.length) {
		const id = ready.shift() as string;
		order.push(id);
		for (const nb of adjacency.get(id) ?? []) {
			const d = (indegree.get(nb) ?? 0) - 1;
			indegree.set(nb, d);
			if (d === 0) ready.push(nb);
		}
	}
	return order.length === state.vertices.length ? order : null;
}

/** A short, plain label for an operation, for the readout. */
export function operationLabel(op: Operation): string {
	const weight = op.weight === undefined ? 1 : op.weight;
	if (op.kind === 'addVertex') return op.vertex ? `Add vertex ${op.vertex}` : 'Add a vertex';
	if (op.kind === 'removeVertex') return `Remove vertex ${op.vertex ?? '?'}`;
	if (op.kind === 'addEdge') return `Add edge ${op.from} to ${op.to}`;
	if (op.kind === 'removeEdge') return `Remove edge ${op.from} to ${op.to}`;
	return `Set the weight on ${op.from} to ${op.to} to ${weight}`;
}

/**
 * A plain sentence describing the graph, for a reader who cannot see the
 * drawing. It names the kind, the counts, and each vertex's neighbours.
 */
export function describeGraph(state: GraphState, spec: GraphSpec): string {
	if (state.vertices.length === 0) return 'An empty graph, with no vertices yet.';
	const kind = `${spec.directed ? 'directed' : 'undirected'}, ${spec.weighted ? 'weighted' : 'unweighted'}`;
	const edgeWord = state.edges.length === 1 ? 'edge' : 'edges';
	const vertexWord = state.vertices.length === 1 ? 'vertex' : 'vertices';
	const parts = state.vertices.map((v) => {
		const nbs = neighbours(state, spec, v);
		if (nbs.length === 0) return `${v} has no neighbours`;
		return `${v} connects to ${nbs.join(' and ')}`;
	});
	return `A ${kind} graph with ${state.vertices.length} ${vertexWord} and ${state.edges.length} ${edgeWord}. ${parts.join('; ')}.`;
}
