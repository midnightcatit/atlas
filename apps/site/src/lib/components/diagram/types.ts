/**
 * The shape the concept-map canvas renders. A view is a title, a lede, a flow
 * direction and a set of typed nodes and edges. The canvas is presentational:
 * it draws whichever view it is handed and knows nothing about the content
 * files that produced it.
 */

/** The eight kinds a node can carry. One look per kind. */
export type GraphNodeKind =
	| 'concept'
	| 'number'
	| 'service'
	| 'system'
	| 'technique'
	| 'tradeoff'
	| 'pitfall'
	| 'protocol';

/** Every kind, in a stable order, for the palette and the legend. */
export const NODE_KINDS: readonly GraphNodeKind[] = [
	'concept',
	'number',
	'service',
	'system',
	'technique',
	'tradeoff',
	'pitfall',
	'protocol'
] as const;

export interface GraphNode {
	id: string;
	label: string;
	kind: GraphNodeKind;
	note?: string;
	/** Where the node points, in the app: a module, an objective, a term. */
	href?: string;
	/** A graph this node drills into, so a map can open a deeper map. */
	childGraphId?: string;
}

/** The data Svelte Flow carries on each node object. */
export type GraphNodeData = { node: GraphNode };

/** What an edge stands for. */
export type GraphEdgeKind = 'contains' | 'feeds' | 'depends' | 'calls' | 'extends';

/** Every edge kind, in a stable order, for the palette and the legend. */
export const EDGE_KINDS: readonly GraphEdgeKind[] = [
	'contains',
	'feeds',
	'depends',
	'calls',
	'extends'
] as const;

export interface GraphEdge {
	from: string;
	to: string;
	kind: GraphEdgeKind;
	label?: string;
}

export interface GraphView {
	id: string;
	title: string;
	lede: string;
	/** Layout flow. `auto` lets the canvas choose from the graph's shape. */
	direction: 'TB' | 'LR' | 'auto';
	nodes: GraphNode[];
	edges: GraphEdge[];
}
