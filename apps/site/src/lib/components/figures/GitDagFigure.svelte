<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A commit graph. Time runs left to right, and each node is a commit that points
	 * back at its parent. The feature branch splits off at B, and the merge commit M
	 * has two parents, C and E, which is what a merge is. A branch is just a name
	 * pointing at one of these nodes.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 't1', label: 'first' },
			{ id: 't2', label: 'second' },
			{ id: 't3', label: 'third' },
			{ id: 't4', label: 'fourth' },
			{ id: 't5', label: 'merge' },
		],
		nodes: [
			{ id: 'a', label: 'A', group: 't1', color: 'var(--signal)' },
			{ id: 'b', label: 'B', group: 't2', color: 'var(--signal)' },
			{ id: 'c', label: 'C (main)', group: 't3', color: 'var(--signal)' },
			{ id: 'd', label: 'D (feature)', group: 't3', color: 'var(--copper)' },
			{ id: 'e', label: 'E', group: 't4', color: 'var(--copper)' },
			{ id: 'm', label: 'M (merge)', group: 't5', color: 'var(--chart-3)' },
		],
		edges: [
			{ from: 'a', to: 'b' },
			{ from: 'b', to: 'c' },
			{ from: 'b', to: 'd', label: 'branch' },
			{ from: 'd', to: 'e' },
			{ from: 'c', to: 'm', label: 'merge' },
			{ from: 'e', to: 'm' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="Each commit points back at its parent, so the history is a directed acyclic graph: nothing can point forward in time. The merge commit M has two parents, C on main and E on the feature branch, and its tree is the combination of both. Because a branch is only a pointer, the whole feature cost two nodes and one merge."
/>
