/**
 * The flow order of a design map, as a list of stops the play control walks.
 *
 * A design's `graph` reads one way: left to right, or top to bottom. The
 * `partition` band each node already carries is that reading order (0 leftmost),
 * so the walk sorts by band first, and within a band by the earliest edge that
 * arrives at the node. Each stop lights its node and the edge the flow arrives
 * on, so stepping through reads the request path the way the map is drawn.
 *
 * Pure and I/O-free: give it a graph, get the stops. No layout, no DOM.
 */
/**
 * The least a graph needs to be walked in flow order. A design's `DesignGraph`
 * fits, and so does a journey's graph, so the same walk drives both maps.
 */
export interface TraceNode {
	id: string;
	label: string;
	/** The node's role or kind, shown in the stop's detail line. */
	role?: string;
	/** A journey node's kind, used when it carries no role. */
	kind?: string;
	annotation?: boolean;
	note?: string;
	responsibilities?: string[];
	partition?: number;
}

export interface TraceEdge {
	from: string;
	to: string;
}

export interface TraceGraph {
	nodes: TraceNode[];
	edges: TraceEdge[];
}

/** One stop on the walk: a node, and the edges the flow arrives on. */
export interface TraceStop {
	nodeId: string;
	/** The node's label, the caption for the stop. */
	title: string;
	/** A short line naming what happens here. */
	detail: string;
	/** The ids of the edges to light with the node. */
	edgeIds: string[];
}

/** The stable id of an edge, the same key the map builds its edges with. */
export function edgeKey(from: string, to: string, i: number): string {
	return `${from}->${to}:${i}`;
}

/** The band a node sits in: its `partition`, or the band after its incoming
 *  neighbours when it carries none, so an unpartitioned node still reads after
 *  the flow that leads to it. Relaxed with a pass cap so a cycle cannot spin. */
function bands(nodes: TraceNode[], edges: TraceGraph['edges']): Map<string, number> {
	const band = new Map<string, number>();
	const unset = new Set<string>();
	for (const node of nodes) {
		if (typeof node.partition === 'number') band.set(node.id, node.partition);
		else {
			band.set(node.id, 0);
			unset.add(node.id);
		}
	}
	for (let pass = 0; pass < nodes.length && unset.size; pass++) {
		let changed = false;
		for (const edge of edges) {
			if (!unset.has(edge.to)) continue;
			const from = band.get(edge.from);
			const to = band.get(edge.to);
			if (from === undefined || to === undefined) continue;
			if (to <= from) {
				band.set(edge.to, from + 1);
				changed = true;
			}
		}
		if (!changed) break;
	}
	return band;
}

/** The index of the earliest edge that arrives at a node, or Infinity. */
function firstArrival(edges: { to: string; i: number }[], id: string): number {
	let min = Infinity;
	for (const edge of edges) if (edge.to === id && edge.i < min) min = edge.i;
	return min;
}

/**
 * Walk a graph in flow order. Annotation nodes are free text beside a store,
 * not steps, so they are left out. A node whose incoming edges all point
 * forward lights the ones that have already been visited, the flow that brought
 * the walk to it.
 */
export function traceStops(graph: TraceGraph): TraceStop[] {
	const nodes = graph.nodes.filter((node) => !node.annotation);
	if (nodes.length === 0) return [];
	const present = new Set(nodes.map((node) => node.id));

	const edges = graph.edges
		.map((edge, i) => ({ ...edge, i, key: edgeKey(edge.from, edge.to, i) }))
		.filter((edge) => present.has(edge.from) && present.has(edge.to));

	const band = bands(nodes, edges);
	const rank = new Map(nodes.map((node, i) => [node.id, i]));

	const ordered = [...nodes].sort((a, b) => {
		const ba = band.get(a.id) ?? 0;
		const bb = band.get(b.id) ?? 0;
		if (ba !== bb) return ba - bb;
		const fa = firstArrival(edges, a.id);
		const fb = firstArrival(edges, b.id);
		if (fa !== fb) return fa - fb;
		return (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0);
	});

	const visited = new Set<string>();
	const stops: TraceStop[] = [];
	for (const node of ordered) {
		const arriving = edges
			.filter((edge) => edge.to === node.id && visited.has(edge.from))
			.map((edge) => edge.key);
		stops.push({
			nodeId: node.id,
			title: node.label,
			detail: [node.role ?? node.kind ?? 'service', node.note ?? node.responsibilities?.[0]]
				.filter(Boolean)
				.join(' · '),
			edgeIds: arriving,
		});
		visited.add(node.id);
	}
	return stops;
}
