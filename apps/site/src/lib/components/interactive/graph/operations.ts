/**
 * The build-mode steppers for the graph builder, as a pure function. Given a
 * spec, the current graph, and one operation, it returns the frames of that
 * edit in order: the graph to draw at each step, the vertices to ring, and the
 * edges being drawn or settled. Nothing here touches the DOM, so a build plays
 * the same way the pathfinder plays a run, and the frames are cheap to test.
 *
 * An impossible operation (one the verdict rejects) has no frames, so the
 * builder shows its verdict without moving the graph.
 */
import {
	applyOperation,
	edgeKey,
	type GraphSpec,
	type GraphState,
	type Operation,
} from './model';
import { verdict } from './verdict';

/** One frame of a build edit: the graph to draw and what to light up. */
export interface OperationStep {
	title: string;
	detail: string;
	state: GraphState;
	/** Vertices to ring, so the reader sees what the step touches. */
	focus: string[];
	/** Edges being drawn or considered now, drawn with the marching dashes. */
	active: string[];
	/** Edges settled by this edit. */
	chosen: string[];
}

/** Every edge that touches a vertex, as canonical keys. */
function incidentKeys(spec: GraphSpec, state: GraphState, vertex: string): string[] {
	return state.edges.filter((e) => e.from === vertex || e.to === vertex).map((e) => edgeKey(spec, e.from, e.to));
}

/** The edges left when every edge touching a vertex is taken out. */
function withoutIncident(state: GraphState, vertex: string): GraphState['edges'] {
	return state.edges.filter((e) => e.from !== vertex && e.to !== vertex);
}

/**
 * The frames for one operation: the moves it makes, in order. An add draws the
 * edge in and then settles it, a remove lifts the edge before it goes, and a
 * removed vertex loses its edges first so the reader sees what leaves with it.
 */
export function operationSteps(spec: GraphSpec, state: GraphState, op: Operation): OperationStep[] {
	if (!verdict(spec, state, op).valid) return [];
	const applied = applyOperation(spec, state, op);

	if (op.kind === 'addVertex') {
		const name = applied.vertices[applied.vertices.length - 1]!;
		return [
			{
				title: `Place ${name}`,
				detail: `${name} appears with no edges yet, so it starts on its own.`,
				state: applied,
				focus: [name],
				active: [],
				chosen: [],
			},
		];
	}

	if (op.kind === 'addEdge') {
		const from = op.from ?? '';
		const to = op.to ?? '';
		const k = edgeKey(spec, from, to);
		return [
			{
				title: `Draw the edge ${from} to ${to}`,
				detail: `${from} and ${to} are joined by a new edge, drawn in as it is added.`,
				state: applied,
				focus: [from, to],
				active: [k],
				chosen: [],
			},
			{
				title: 'The edge settles',
				detail: 'The edge is part of the graph now, so a traversal can cross it.',
				state: applied,
				focus: [from, to],
				active: [],
				chosen: [k],
			},
		];
	}

	if (op.kind === 'removeEdge') {
		const from = op.from ?? '';
		const to = op.to ?? '';
		const k = edgeKey(spec, from, to);
		return [
			{
				title: `Lift the edge ${from} to ${to}`,
				detail: `${from} and ${to} still meet for this step, so the edge to remove is seen before it goes.`,
				state,
				focus: [from, to],
				active: [k],
				chosen: [],
			},
			{
				title: 'The edge is gone',
				detail: `The edge between ${from} and ${to} leaves the graph.`,
				state: applied,
				focus: [from, to],
				active: [],
				chosen: [],
			},
		];
	}

	if (op.kind === 'removeVertex') {
		const v = op.vertex ?? '';
		const incident = incidentKeys(spec, state, v);
		const frames: OperationStep[] = [
			{
				title: `Mark ${v} for removal`,
				detail: `${v} is leaving, and its ${incident.length} incident ${incident.length === 1 ? 'edge goes' : 'edges go'} with it.`,
				state,
				focus: [v],
				active: incident,
				chosen: [],
			},
		];
		if (incident.length > 0) {
			frames.push({
				title: 'The incident edges come off',
				detail: `Every edge that touched ${v} is removed first, leaving ${v} on its own.`,
				state: { vertices: [...state.vertices], edges: withoutIncident(state, v) },
				focus: [v],
				active: [],
				chosen: [],
			});
		}
		frames.push({
			title: `${v} is gone`,
			detail: `${v} leaves the graph.`,
			state: applied,
			focus: [],
			active: [],
			chosen: [],
		});
		return frames;
	}

	// setWeight
	const from = op.from ?? '';
	const to = op.to ?? '';
	const weight = op.weight ?? 1;
	return [
		{
			title: `The weight on ${from} to ${to} becomes ${weight}`,
			detail: 'The label on the edge is rewritten, and the edge is lit so the change is seen.',
			state: applied,
			focus: [from, to],
			active: [edgeKey(spec, from, to)],
			chosen: [],
		},
	];
}
