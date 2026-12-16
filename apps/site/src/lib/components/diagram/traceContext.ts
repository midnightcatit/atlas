/**
 * How the map tells its nodes which one the play control is on, without
 * rebuilding them. Svelte Flow keeps a node's measured size only while the node
 * object identity is stable, so the trace state cannot ride on the node data; it
 * rides on this context instead, next to the hover focus. A node reads `nodeId`
 * and compares it to its own id. Edges are rebuilt by the map already, so they
 * take their trace style from the map directly.
 */
export const GRAPH_TRACE = Symbol('system-map-trace');

export interface GraphTrace {
	/** The node the walk is on, or null when the walk is off. */
	readonly nodeId: string | null;
	/** True while a stop is selected. */
	readonly active: boolean;
}

/** The fallback a node uses when it is rendered outside a traced map. */
export const NO_TRACE: GraphTrace = { nodeId: null, active: false };
