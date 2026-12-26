/**
 * The graphs the graph interactive ships with, as data. The builder gets one
 * starting graph and a short script Play mode walks, chosen to make the traverse
 * verdict flip as edges come and go. The pathfinder gets one graph per algorithm,
 * each shaped so that algorithm's story reads clearly: a layered graph for
 * breadth-first, a branchy one for depth-first, a DAG for a topological order,
 * weighted ones for Dijkstra and the minimum spanning tree.
 */
import type { AlgorithmId } from './algorithms';
import type { Edge, GraphSpec, GraphState, Operation } from './model';

function edge(from: string, to: string, weight = 1): Edge {
	return { from, to, weight };
}

export interface BuilderPreset {
	id: string;
	title: string;
	lede: string;
	caption: string;
	spec: GraphSpec;
	initial: GraphState;
	/** The canonical operations Play mode steps through, in order. */
	play: Operation[];
}

export interface PathPreset {
	algorithm: AlgorithmId;
	title: string;
	lede: string;
	caption: string;
	spec: GraphSpec;
	graph: GraphState;
	/** The vertex the run starts from. Ignored by the topological sort. */
	start: string;
}

/** A path of four vertices, to be broken and rejoined, so the traverse verdict flips. */
export const BUILDER_PRESET: BuilderPreset = {
	id: 'graph-builder',
	title: 'Build a graph',
	lede: 'Add and remove vertices and edges, make the graph directed or weighted, and watch the verdict answer each move. The traverse line says whether one walk can still reach every vertex.',
	spec: { directed: false, weighted: false },
	initial: {
		vertices: ['A', 'B', 'C', 'D'],
		edges: [edge('A', 'B'), edge('B', 'C'), edge('C', 'D')],
	},
	play: [
		{ kind: 'removeEdge', from: 'B', to: 'C' },
		{ kind: 'addEdge', from: 'B', to: 'D' },
		{ kind: 'addEdge', from: 'C', to: 'D' },
		{ kind: 'addVertex', vertex: 'E' },
		{ kind: 'addEdge', from: 'A', to: 'E' },
	],
	caption:
		'A graph is vertices and the edges between them. Cut the middle edge and the walk from A stops reaching half the graph; add edges back and the reach returns one vertex at a time. The verdict panel reports each move, and the traverse line is the same reachability question every search asks before it runs.',
};

/** A layered graph: breadth-first reaches each layer before the next. */
export const BFS_PRESET: PathPreset = {
	algorithm: 'bfs',
	title: 'Breadth-first search',
	lede: 'A queue settles everything one edge away, then two, so each vertex is reached by the fewest edges. The badge on a vertex is its distance from the start.',
	spec: { directed: false, weighted: false },
	graph: {
		vertices: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
		edges: [edge('A', 'B'), edge('A', 'C'), edge('B', 'D'), edge('B', 'E'), edge('C', 'F'), edge('E', 'G')],
	},
	start: 'A',
	caption:
		'Breadth-first search keeps a queue. It settles the start, then every vertex one edge away, then every vertex two edges away, so the distance it records is the fewest edges from the start. In an unweighted graph that fewest-edges path is the shortest path, which is the promise breadth-first makes and depth-first does not.',
};

/** A branchy graph: depth-first dives one way to the end before backing up. */
export const DFS_PRESET: PathPreset = {
	algorithm: 'dfs',
	title: 'Depth-first search',
	lede: 'A stack follows one branch as far as it goes, then backs up. The same edges, a different order: watch the walk dive and return.',
	spec: { directed: false, weighted: false },
	graph: {
		vertices: ['A', 'B', 'C', 'D', 'E', 'F'],
		edges: [edge('A', 'B'), edge('A', 'C'), edge('B', 'D'), edge('D', 'E'), edge('C', 'F')],
	},
	start: 'A',
	caption:
		'Depth-first search keeps a stack, so it follows one branch to its end before it backs up. It does not promise the fewest edges, but it is the tool for the questions about structure: whether there is a cycle, whether one vertex can reach another, and the topological order of a set of tasks.',
};

/** A directed acyclic graph: the tasks and what must come first. */
export const TOPOLOGICAL_PRESET: PathPreset = {
	algorithm: 'topological',
	title: 'Topological sort',
	lede: 'Each vertex shows how many arrows still point at it. Take a vertex with none left, drop its arrows, and repeat until every task is placed.',
	spec: { directed: true, weighted: false },
	graph: {
		vertices: ['A', 'B', 'C', 'D', 'E', 'F'],
		edges: [
			edge('A', 'B'),
			edge('A', 'C'),
			edge('B', 'D'),
			edge('C', 'D'),
			edge('D', 'E'),
			edge('C', 'F'),
			edge('E', 'F'),
		],
	},
	start: 'A',
	caption:
		'A topological order lists the vertices so every arrow points forward, which is the order a build or a set of prerequisites has to run in. A vertex is ready when nothing points at it any more, so the count of incoming edges is the whole state. A cycle means no such order exists, because two vertices would each have to come first.',
};

/** A weighted graph with a route cheaper than the direct edge. */
export const DIJKSTRA_PRESET: PathPreset = {
	algorithm: 'dijkstra',
	title: "Dijkstra's shortest path",
	lede: 'A priority queue settles the closest vertex first. The badge is the running shortest distance from the start, and it can drop when a cheaper route appears.',
	spec: { directed: false, weighted: true },
	graph: {
		vertices: ['A', 'B', 'C', 'D', 'E'],
		edges: [
			edge('A', 'B', 4),
			edge('A', 'C', 2),
			edge('C', 'B', 1),
			edge('B', 'D', 5),
			edge('C', 'D', 8),
			edge('C', 'E', 10),
			edge('D', 'E', 2),
		],
	},
	start: 'A',
	caption:
		"With edge weights, the fewest edges is no longer the cheapest route, so breadth-first needs a priority queue in place of its plain queue. Dijkstra's algorithm settles the closest unsettled vertex each step, and because the weights are non-negative a settled distance is final. The direct edge from A to B costs 4, but going through C costs 3, and the running badge shows the improvement the moment it is found.",
};

/** A weighted graph whose cheapest connecting edges are not the shortest. */
export const MST_PRESET: PathPreset = {
	algorithm: 'mst',
	title: 'Minimum spanning tree',
	lede: 'Grow one tree from the start, each step adding the cheapest edge that reaches a new vertex. The chosen edges are the cheapest way to connect every vertex.',
	spec: { directed: false, weighted: true },
	graph: {
		vertices: ['A', 'B', 'C', 'D', 'E', 'F'],
		edges: [
			edge('A', 'B', 6),
			edge('A', 'C', 1),
			edge('A', 'D', 5),
			edge('B', 'C', 5),
			edge('B', 'E', 3),
			edge('C', 'D', 5),
			edge('C', 'E', 6),
			edge('C', 'F', 4),
			edge('D', 'F', 2),
			edge('E', 'F', 6),
		],
	},
	start: 'A',
	caption:
		'A minimum spanning tree is the cheapest set of edges that connects every vertex with no cycle. Growing it from one vertex and always taking the cheapest edge that reaches a new one is Prim\'s algorithm. It is the same greedy reach as the shortest-path walk, with a different cost to compare: here the cost is the edge alone, not the distance travelled to reach it.',
};

export const PATH_PRESETS: Record<AlgorithmId, PathPreset> = {
	bfs: BFS_PRESET,
	dfs: DFS_PRESET,
	topological: TOPOLOGICAL_PRESET,
	dijkstra: DIJKSTRA_PRESET,
	mst: MST_PRESET,
};

/** The order the pathfinder offers its algorithms. */
export const ALGORITHM_ORDER: AlgorithmId[] = ['bfs', 'dfs', 'topological', 'dijkstra', 'mst'];

/** A short label for an algorithm button. */
export const ALGORITHM_LABEL: Record<AlgorithmId, string> = {
	bfs: 'Breadth-first',
	dfs: 'Depth-first',
	topological: 'Topological',
	dijkstra: 'Dijkstra',
	mst: 'Min spanning tree',
};
