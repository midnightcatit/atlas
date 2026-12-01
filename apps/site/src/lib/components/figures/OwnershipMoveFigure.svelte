<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Ownership, move and borrow, as a flow diagram: a value is created with one
	 * owner, can be moved to a new owner (the old name stops working), or borrowed
	 * for a while, and is dropped exactly once when its owner goes out of scope.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'create', label: 'create' },
			{ id: 'use', label: 'use' },
			{ id: 'end', label: 'end of scope' },
		],
		nodes: [
			{ id: 'alloc', label: 'value allocated, owner a', group: 'create', color: 'var(--chart-1)' },
			{ id: 'move', label: 'move into b (a is dead)', group: 'use', color: 'var(--copper)' },
			{ id: 'borrow', label: 'borrow &value (many ok)', group: 'use', color: 'var(--chart-2)' },
			{ id: 'mut', label: 'borrow &mut value (one only)', group: 'use', color: 'var(--chart-3)' },
			{ id: 'drop', label: 'drop runs once', group: 'end', color: 'var(--chart-5)' },
		],
		edges: [
			{ from: 'alloc', to: 'move' },
			{ from: 'alloc', to: 'borrow' },
			{ from: 'borrow', to: 'mut', label: 'not at the same time' },
			{ from: 'move', to: 'drop' },
			{ from: 'mut', to: 'drop' },
			{ from: 'borrow', to: 'drop' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={300}
	caption="One owner, moves that retire the old name, many shared borrows or one exclusive borrow, and exactly one drop. That is the whole rule set, and it is why a use-after-free or a double free cannot compile."
/>
