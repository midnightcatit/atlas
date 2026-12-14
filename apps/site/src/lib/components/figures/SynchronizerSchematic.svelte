<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A two-flop synchronizer, as a flow diagram: an outside signal gets a full
	 * clock to settle before the rest of the logic reads it.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'async', label: 'Async' },
			{ id: 'sync', label: 'Destination clock' },
		],
		nodes: [
			{ id: 'in', label: 'async in', group: 'async', color: 'var(--copper)' },
			{ id: 'ff1', label: 'FF 1', group: 'sync', color: 'var(--signal)' },
			{ id: 'ff2', label: 'FF 2', group: 'sync', color: 'var(--signal)' },
			{ id: 'out', label: 'stable to logic', group: 'sync', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'in', to: 'ff1', label: 'any clock' },
			{ from: 'ff1', to: 'ff2' },
			{ from: 'ff2', to: 'out', label: 'settled' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="A metastable value from stage 1 has a whole clock to settle before stage 2 reads it, which turns an unbounded risk into a mean time between failures you can quote."
/>
