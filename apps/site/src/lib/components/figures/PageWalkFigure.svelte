<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The page walk, as a flow diagram: on a TLB miss the hardware reads the page
	 * table level by level, and each level is another memory read.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'va', label: 'Address' },
			{ id: 'walk', label: 'Page table walk' },
			{ id: 'out', label: 'Result' },
		],
		nodes: [
			{ id: 'va', label: 'virtual address', group: 'va', color: 'var(--chart-2)' },
			{ id: 'l1', label: 'level 1 table', group: 'walk', color: 'var(--chart-5)' },
			{ id: 'l2', label: 'level 2 table', group: 'walk', color: 'var(--chart-5)' },
			{ id: 'frame', label: 'frame', group: 'out', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'va', to: 'l1', label: 'top bits' },
			{ from: 'l1', to: 'l2', label: 'next bits' },
			{ from: 'l2', to: 'frame', label: 'entry' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={200}
	caption="A two-level walk is two dependent loads; a four-level walk on 64-bit x86 is four, and each one can miss in the data cache too."
/>
