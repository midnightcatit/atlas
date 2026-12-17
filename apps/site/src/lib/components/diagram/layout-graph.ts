/**
 * The pure half of the system map layout: the shapes, the ELK graph built from
 * a request, and the small fallback used when ELK cannot run. Kept apart from
 * `layout.ts` so the worker and the runner can both import it without pulling
 * the worker URL into the worker bundle.
 */

export interface LayoutNode {
	id: string;
	width: number;
	height: number;
	/** An ordered band the node is pinned to, so the flow reads one way. */
	partition?: number;
}

export interface LayoutEdge {
	from: string;
	to: string;
}

export interface LayoutInput {
	direction: 'TB' | 'LR';
	edgeRouting: 'POLYLINE';
	nodes: LayoutNode[];
	edges: LayoutEdge[];
	/** The container's width over height, so the layout fills the space it is given. */
	aspect?: number;
	/**
	 * Fold a long chain into rows to fit the canvas (auto layout). Off for a manual
	 * direction, which lays the graph out one way however wide or tall it gets.
	 */
	wrap?: boolean;
	/**
	 * Extra ELK layout options, merged over the defaults. Lets one caller tune
	 * spacing or ordering without changing every other graph.
	 */
	options?: Record<string, string>;
}

export type LayoutPositions = Record<string, { x: number; y: number }>;

export interface LayoutOutput {
	positions: LayoutPositions;
	engine: 'elk' | 'fallback';
}

/** The message the worker receives, and the reply it sends back. */
export interface LayoutRequest extends LayoutInput {
	id: number;
}

export interface LayoutReply {
	id: number;
	positions?: LayoutPositions;
	error?: string;
}

/**
 * The ELK graph built from a request. Pure, so the mapping is testable. Edges
 * that point at a node outside the view are dropped, since ELK rejects a
 * dangling edge and the fallback ignores it anyway.
 */
export function buildElkGraph(input: LayoutInput) {
	const known = new Set(input.nodes.map((node) => node.id));
	const wrap = input.wrap ?? true;
	const partitioned = input.nodes.some((node) => node.partition != null);
	return {
		id: 'root',
		layoutOptions: {
			'elk.algorithm': 'layered',
			'elk.direction': input.direction === 'TB' ? 'DOWN' : 'RIGHT',
			'elk.edgeRouting': input.edgeRouting,
			// Room for the text written on an edge, without stretching the map so
			// far that the nodes shrink: the label may also wrap, so a moderate gap
			// is enough.
			'elk.layered.spacing.nodeNodeBetweenLayers': '112',
			'elk.spacing.nodeNode': '68',
			'elk.layered.spacing.edgeNodeBetweenLayers': '38',
			'elk.padding': '[top=72,left=56,bottom=64,right=72]',
			// Auto layout: a long chain has no two-dimensional freedom in a plain
			// layered layout, so it comes out as one very wide row and fit-view
			// shrinks it to unreadable. The wrapping pass folds long layers into
			// rows, and the aspect ratio tells it the shape of the canvas. A manual
			// direction skips both, so it goes fully one way.
			...(wrap
				? {
						'elk.layered.wrapping.strategy': 'MULTI_EDGE',
						'elk.layered.wrapping.cutting.strategy': 'MSD',
						'elk.layered.wrapping.cutting.msd.freedom': '1',
						...(input.aspect ? { 'elk.aspectRatio': input.aspect.toFixed(2) } : {}),
					}
				: {}),
			...(partitioned ? { 'elk.partitioning.activate': 'true' } : {}),
			...(input.options ?? {}),
		} as Record<string, string>,
		children: input.nodes.map((node) => ({
			id: node.id,
			width: Math.max(1, node.width),
			height: Math.max(1, node.height),
			...(node.partition != null
				? { layoutOptions: { 'elk.partitioning.partition': String(node.partition) } }
				: {}),
		})),
		edges: input.edges
			.filter((edge) => known.has(edge.from) && known.has(edge.to))
			.map((edge, i) => ({
				id: `e${i}`,
				sources: [edge.from],
				targets: [edge.to],
			})),
	};
}

/**
 * A small layered layout used when ELK cannot run. It places nodes by their
 * longest-path depth from the sources: a column per depth in a top-to-bottom
 * graph, a row per depth left-to-right. Deterministic, so it is also the shape
 * the tests pin.
 */
export function fallbackLayout(input: LayoutInput): LayoutPositions {
	const ids = input.nodes.map((n) => n.id);
	const known = new Set(ids);
	const indegree = new Map(ids.map((id) => [id, 0]));
	const next = new Map(ids.map((id) => [id, [] as string[]]));
	for (const edge of input.edges) {
		if (!known.has(edge.from) || !known.has(edge.to)) continue;
		next.get(edge.from)?.push(edge.to);
		indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
	}

	const depth = new Map(ids.map((id) => [id, 0]));
	const remaining = new Map(indegree);
	const queue = ids.filter((id) => (indegree.get(id) ?? 0) === 0);
	while (queue.length) {
		const id = queue.shift() as string;
		for (const to of next.get(id) ?? []) {
			depth.set(to, Math.max(depth.get(to) ?? 0, (depth.get(id) ?? 0) + 1));
			remaining.set(to, (remaining.get(to) ?? 1) - 1);
			if ((remaining.get(to) ?? 0) === 0) queue.push(to);
		}
	}
	// A pinned partition wins over the derived depth, so the fallback keeps the
	// same left-to-right order the ELK pass was asked for.
	for (const node of input.nodes) {
		if (node.partition != null) depth.set(node.id, node.partition);
	}

	const byDepth = new Map<number, string[]>();
	for (const id of ids) {
		const d = depth.get(id) ?? 0;
		const list = byDepth.get(d);
		if (list) list.push(id);
		else byDepth.set(d, [id]);
	}

	const sizeById = new Map(input.nodes.map((n) => [n.id, n]));
	const GAP = 48;
	const positions: LayoutPositions = {};
	for (const [d, list] of [...byDepth.entries()].sort((a, b) => a[0] - b[0])) {
		list.forEach((id, i) => {
			const size = sizeById.get(id);
			if (input.direction === 'LR') {
				positions[id] = { x: d * (280 + GAP), y: i * ((size?.height ?? 64) + GAP) };
			} else {
				positions[id] = { x: i * ((size?.width ?? 220) + GAP), y: d * (120 + GAP) };
			}
		});
	}
	return positions;
}

/** A node's provisional spot before ELK has run, so it can be measured. */
export function provisionalPositions(ids: string[]): LayoutPositions {
	const columns = Math.max(1, Math.ceil(Math.sqrt(ids.length)));
	const positions: LayoutPositions = {};
	ids.forEach((id, i) => {
		const col = i % columns;
		const row = Math.floor(i / columns);
		positions[id] = { x: col * 260, y: row * 140 };
	});
	return positions;
}
