/**
 * The design data model: the shape of a design, its map, and the small pieces
 * the map is made of. One template reads all three kinds of design.
 */
/** The three kinds of design page. One template reads all three. */
export type DesignKind = 'product' | 'component' | 'pattern';

/** One domain per design, matching the facet rail a reader browses by. */
export type DesignDomain =
	| 'Infrastructure and platform'
	| 'Storage and files'
	| 'Media and streaming'
	| 'Social and feeds'
	| 'Messaging and realtime'
	| 'Search and discovery'
	| 'Geo and location'
	| 'Commerce and payments'
	| 'Scheduling and jobs'
	| 'Analytics and metrics'
	| 'Productivity and collaboration'
	| 'AI and machine learning'
	| 'Gaming'
	| 'Identity and security';

/** How much of the distributed toolkit a design forces you to hold. */
export type DesignDifficulty = 'entry' | 'mid' | 'senior';

/** The three rungs of a deep dive. */
export type DesignRung = 'know' | 'deeper' | 'production';

/** The seniority a rung is written for. */
export type DesignSeniority = 'mid' | 'senior' | 'staff';

/** One rung of the deep-dive ladder: what to know, go deeper, or run in production. */
export interface DesignLevel {
	rung: DesignRung;
	seniority: DesignSeniority;
	text: string;
}

/** The three anchors every design ends on. */
export interface DesignAnchors {
	/** The real systems and provider names, so the reader has heard of them. */
	whereItRuns: string;
	/** A self-test that feeds the review queue: the whole design in five sentences. */
	explainInFive: string[];
	/** The failure that actually happens in production, not the happy path. */
	productionFailure: string;
	/** Why the design is shaped this way: the forces behind the choices, in the
	    reader's world, so a decision never reads as arbitrary. */
	why?: string[];
}

/** The role a node plays on the map. The role drives the shape it is drawn as. */
export type NodeRole = 'client' | 'service' | 'store' | 'cache' | 'queue' | 'external';

/** What an edge stands for on the map: the request path or the data path. */
export type DesignEdgeKind = 'request' | 'response' | 'async' | 'write' | 'read';

/**
 * One node on the design map. `role` drives the shape; `design` is the slug of the
 * component this node hand-waves, so a click drills into that component's page. An
 * annotation node is free text (a data model, a note) with no role and no shape.
 */
export interface DesignGraphNode {
	id: string;
	label: string;
	role?: NodeRole;
	/** Free text beside a node (the data model, a caveat). Drawn as an annotation. */
	annotation?: boolean;
	/** For an annotation node: the node id it sits beside, the store it describes. */
	beside?: string;
	/**
	 * The left-to-right band the node sits in, 0 leftmost. A layout hint so the
	 * flow reads one way on the map; omitted nodes fall where the edges lead.
	 */
	partition?: number;
	note?: string;
	responsibilities?: string[];
	/** The design slug this node drills into, e.g. `redis`. */
	design?: string;
}

export interface DesignGraphEdge {
	from: string;
	to: string;
	/** The interface the edge carries, e.g. `POST /urls`. Drawn on the edge. */
	label: string;
	kind: DesignEdgeKind;
}

export interface DesignGraph {
	nodes: DesignGraphNode[];
	edges: DesignGraphEdge[];
}

export interface Design {
	id: string;
	slug: string;
	title: string;
	/** One line naming the problem. */
	lede: string;
	/** Module ids the design draws on. */
	modules: string[];
	/** product, component, or pattern. Picks the template and the drill. */
	kind: DesignKind;
	domain: DesignDomain;
	difficulty: DesignDifficulty;
	/** Component slugs this design hand-waves, so a node can drill into one. */
	components: string[];
	/** Pattern slugs this design relies on. */
	patterns: string[];
	/** The deep dives as a ladder: know this, go deeper, production detail. */
	levels: DesignLevel[];
	/** The three anchors: where this runs, explain it in five, the failure. */
	anchors: DesignAnchors;
	/** The map. A design with one renders the new template; one without keeps the old page. */
	graph?: DesignGraph;
	/** The full system as one map, drawn in the final design section: every
	    component the design hand-waves, so the end state is a picture and not
	    only prose. Falls back to `graph` when a design has nothing richer. */
	finalGraph?: DesignGraph;
}
