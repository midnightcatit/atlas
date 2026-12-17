<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The claims spine as a figure: each piece of work on the left, the concept
	 * that defends it on the right. The right column is what the reader has to be
	 * able to say without notes.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'claim', label: 'the work' },
			{ id: 'concept', label: 'the concept that defends it' },
		],
		nodes: [
			{ id: 'c1', label: 'static linking for ABI-safe plugins', group: 'claim', color: 'var(--chart-2)' },
			{ id: 'k1', label: 'the C API as a stable boundary', group: 'concept', color: 'var(--chart-1)' },
			{ id: 'c2', label: 'allocator configuration', group: 'claim', color: 'var(--chart-2)' },
			{ id: 'k2', label: 'device memory and memory spaces', group: 'concept', color: 'var(--chart-1)' },
			{ id: 'c3', label: 'zero-copy via reference counting', group: 'claim', color: 'var(--chart-2)' },
			{ id: 'k3', label: 'buffers, donation, external references', group: 'concept', color: 'var(--chart-1)' },
			{ id: 'c4', label: 'a runtime switch and fusion', group: 'claim', color: 'var(--chart-2)' },
			{ id: 'k4', label: 'the graph executor and fusion', group: 'concept', color: 'var(--chart-1)' },
			{ id: 'c5', label: 'per-table counter validation', group: 'claim', color: 'var(--chart-2)' },
			{ id: 'k5', label: 'counters and per-table rules', group: 'concept', color: 'var(--chart-1)' },
			{ id: 'c6', label: 'a GPU load signal for shedding', group: 'claim', color: 'var(--chart-2)' },
			{ id: 'k6', label: 'execution time as the load signal', group: 'concept', color: 'var(--chart-1)' },
		],
		edges: [
			{ from: 'c1', to: 'k1' },
			{ from: 'c2', to: 'k2' },
			{ from: 'c3', to: 'k3' },
			{ from: 'c4', to: 'k4' },
			{ from: 'c5', to: 'k5' },
			{ from: 'c6', to: 'k6' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={560}
	caption="Every claim has a concept behind it. The interface work stands on the C API as a stable boundary; the allocator and buffer work on device memory and reference counting; the runtime switch on the graph executor and fusion; the validation work on counters and per-table rules; the load work on execution time as the honest signal. If you can say the concept, the claim is on something solid, and the follow-up question has an answer."
/>
