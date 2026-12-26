/**
 * The verdict core for the graph builder. Given a spec, the current graph, and
 * an operation the reader is trying, it answers whether the operation is
 * possible, why, what it costs, and whether a traversal can still reach every
 * vertex once the operation is applied. It is pure and knows nothing about the
 * canvas, so the reasoning can be tested on its own, the way the structure and
 * tree verdicts are.
 */
import {
	applyOperation,
	degree,
	findEdge,
	isStronglyConnected,
	nextVertexLabel,
	reachableFrom,
	type GraphSpec,
	type GraphState,
	type Operation,
} from './model';

/** The answer: whether it is possible, why, the cost, and the traverse readout. */
export interface GraphVerdict {
	valid: boolean;
	why: string;
	cost: string;
	/** A sentence about whether one traversal can reach every vertex. */
	traverse: string;
}

const NOT_POSSIBLE = 'not possible';

function plural(n: number, word: string): string {
	return n === 1 ? word : `${word}s`;
}

/**
 * A plain sentence about whether a traversal reaches everything. It reads the
 * graph the operation would leave behind, so the readout follows the edit.
 */
export function traverseReport(spec: GraphSpec, state: GraphState): string {
	const n = state.vertices.length;
	if (n === 0) return 'There is nothing to traverse yet.';
	if (n === 1) return 'A single vertex is reachable on its own.';

	const asUndirected: GraphSpec = { directed: false, weighted: spec.weighted };
	const start = state.vertices[0]!;
	const seen = reachableFrom(state, asUndirected, start);
	if (seen.size < n) {
		const missing = state.vertices.filter((v) => !seen.has(v));
		const verb = missing.length === 1 ? 'is' : 'are';
		return `A traversal from ${start} reaches ${seen.size} of ${n} vertices. ${missing.join(' and ')} ${verb} cut off.`;
	}

	if (spec.directed) {
		if (isStronglyConnected(state)) {
			return `Every vertex can reach every other, so a traversal from any vertex reaches all ${n}.`;
		}
		return `A traversal reaches all ${n} when the arrows are ignored, but not every vertex can reach every other.`;
	}
	return `A traversal from any vertex reaches all ${n} vertices.`;
}

/** The verdict for one operation: possible, why, the cost, and the traverse readout. */
export function verdict(spec: GraphSpec, state: GraphState, op: Operation): GraphVerdict {
	const after = applyOperation(spec, state, op);
	const traverse = traverseReport(spec, after);

	if (op.kind === 'addVertex') {
		const name = op.vertex && op.vertex.trim() ? op.vertex.trim() : nextVertexLabel(state);
		if (state.vertices.includes(name)) {
			return { valid: false, why: `A vertex named ${name} is already here.`, cost: NOT_POSSIBLE, traverse };
		}
		return {
			valid: true,
			why: `A new vertex ${name} is added with no edges yet, so it starts on its own.`,
			cost: 'O(1)',
			traverse,
		};
	}

	if (op.kind === 'removeVertex') {
		const v = op.vertex ?? '';
		if (!state.vertices.includes(v)) {
			return { valid: false, why: `There is no vertex named ${v}.`, cost: NOT_POSSIBLE, traverse };
		}
		const d = degree(state, spec, v);
		return {
			valid: true,
			why: `The vertex is removed, and its ${d} incident ${plural(d, 'edge')} go with it.`,
			cost: 'O(degree)',
			traverse,
		};
	}

	if (op.kind === 'addEdge') {
		const { from, to } = op;
		if (!from || !to) {
			return { valid: false, why: 'Pick two vertices to join.', cost: NOT_POSSIBLE, traverse };
		}
		if (!state.vertices.includes(from) || !state.vertices.includes(to)) {
			return { valid: false, why: 'Both endpoints must be vertices in the graph.', cost: NOT_POSSIBLE, traverse };
		}
		if (from === to) {
			return { valid: false, why: 'A vertex cannot connect to itself.', cost: NOT_POSSIBLE, traverse };
		}
		if (findEdge(state, spec, from, to)) {
			return { valid: false, why: `An edge between ${from} and ${to} is already here.`, cost: NOT_POSSIBLE, traverse };
		}
		const weight = op.weight === undefined ? 1 : op.weight;
		const what = spec.weighted ? `, with weight ${weight}` : '';
		return {
			valid: true,
			why: `An edge joins ${from} and ${to}${what}.${spec.directed ? ' The arrow runs one way.' : ' The edge is two-way.'}`,
			cost: 'O(1)',
			traverse,
		};
	}

	if (op.kind === 'removeEdge') {
		const { from, to } = op;
		if (!from || !to || !findEdge(state, spec, from, to)) {
			return { valid: false, why: `There is no edge between ${from} and ${to}.`, cost: NOT_POSSIBLE, traverse };
		}
		return { valid: true, why: `The edge between ${from} and ${to} is removed.`, cost: 'O(1)', traverse };
	}

	// setWeight
	const { from, to } = op;
	if (!spec.weighted) {
		return { valid: false, why: 'This graph is unweighted, so an edge has no weight to set.', cost: NOT_POSSIBLE, traverse };
	}
	if (!from || !to || !findEdge(state, spec, from, to)) {
		return { valid: false, why: `There is no edge between ${from} and ${to}.`, cost: NOT_POSSIBLE, traverse };
	}
	const weight = op.weight === undefined ? 1 : op.weight;
	return { valid: true, why: `The weight on ${from} to ${to} becomes ${weight}.`, cost: 'O(1)', traverse };
}

/** One frame of the builder's play-through: the operation, its verdict, and the graph after it. */
export interface BuilderFrame {
	op: Operation;
	verdict: GraphVerdict;
	state: GraphState;
	/** The vertices to ring, so the reader sees what the operation touches. */
	focus: string[];
}

/**
 * Flatten a scripted sequence of operations into the frames Play mode walks. Each
 * operation contributes one frame: the graph it leaves behind, its verdict, and
 * the endpoints it touches. An impossible operation leaves the graph unchanged
 * but still shows its verdict rather than being skipped.
 */
export function playFrames(spec: GraphSpec, initial: GraphState, ops: Operation[]): BuilderFrame[] {
	let state = initial;
	const frames: BuilderFrame[] = [];
	for (const op of ops) {
		const v = verdict(spec, state, op);
		const focus = [op.vertex, op.from, op.to].filter((x): x is string => Boolean(x));
		if (v.valid) state = applyOperation(spec, state, op);
		frames.push({ op, verdict: v, state, focus });
	}
	return frames;
}
