/**
 * The shape every Svelte Flow diagram shares: groups are boundaries, nodes are
 * services or stages, edges are calls or flows. Figures build one of these and
 * hand it to FlowDiagram, so there is one diagram engine, not one per figure.
 */
export interface FlowGroup {
	id: string;
	label: string;
}

export interface FlowNodeData {
	id: string;
	label: string;
	group: string;
	/** A CSS colour for the node border and tint. Defaults to steel. */
	color?: string;
	/** Where the node opens, when it stands for something a reader can visit. */
	href?: string;
}

export interface FlowEdgeData {
	from: string;
	to: string;
	label?: string;
}

export interface FlowGraph {
	groups: FlowGroup[];
	nodes: FlowNodeData[];
	edges: FlowEdgeData[];
}
