<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * One graph, two traversals. The graph is small and fixed; the columns are the
	 * breadth-first layers from the start vertex A. BFS reads the columns left to
	 * right, so it finds the fewest-edge route to every vertex first. DFS instead
	 * dives down one branch and backtracks, which is a different order over the
	 * same edges.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'l0', label: 'start' },
			{ id: 'l1', label: 'one edge' },
			{ id: 'l2', label: 'two edges' },
			{ id: 'l3', label: 'three edges' },
		],
		nodes: [
			{ id: 'a', label: 'A', group: 'l0', color: 'var(--copper)' },
			{ id: 'b', label: 'B', group: 'l1', color: 'var(--signal)' },
			{ id: 'c', label: 'C', group: 'l1', color: 'var(--signal)' },
			{ id: 'd', label: 'D', group: 'l2', color: 'var(--chart-2)' },
			{ id: 'e', label: 'E', group: 'l2', color: 'var(--chart-2)' },
			{ id: 'f', label: 'F', group: 'l3', color: 'var(--chart-6)' },
			{ id: 'g', label: 'G', group: 'l3', color: 'var(--chart-6)' },
		],
		edges: [
			{ from: 'a', to: 'b' },
			{ from: 'a', to: 'c' },
			{ from: 'b', to: 'd' },
			{ from: 'b', to: 'e' },
			{ from: 'c', to: 'f' },
			{ from: 'e', to: 'g' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={320}
	caption="Breadth-first search from A visits A, then B and C, then D and E, then F and G: the columns are the layers. Depth-first search from A goes A, B, D, back to E, down to G, then C and F. Both touch every vertex and edge once, so each costs time proportional to vertices plus edges; only BFS promises the fewest edges to each vertex."
/>
