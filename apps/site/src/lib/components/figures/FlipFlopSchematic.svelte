<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The master-slave D flip-flop, as a flow diagram: two latches in series on
	 * opposite clock phases, so the value is captured once per edge.
	 */
	const graph: FlowGraph = {
		groups: [{ id: 'ff', label: 'D flip-flop' }],
		nodes: [
			{ id: 'd', label: 'D', group: 'ff', color: 'var(--chart-2)' },
			{ id: 'master', label: 'master (CLK low)', group: 'ff', color: 'var(--chart-3)' },
			{ id: 'slave', label: 'slave (CLK high)', group: 'ff', color: 'var(--chart-3)' },
			{ id: 'q', label: 'Q', group: 'ff', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'd', to: 'master' },
			{ from: 'master', to: 'slave', label: 'edge' },
			{ from: 'slave', to: 'q' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={440}
	caption="The master is transparent while the clock is low, the slave while it is high. In between, the value is frozen, so state changes once per edge."
/>
