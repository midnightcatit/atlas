<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A market-data filter as a hardware pipeline. Each stage is a physical block
	 * of logic, and data flows through them one message per clock. There is no
	 * fetch, no decode, and no branch, so the latency is fixed and the same for
	 * every message, which is the whole point of doing it in the fabric.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'io', label: 'On the wire' },
			{ id: 'fabric', label: 'In the fabric' },
			{ id: 'out', label: 'To the host' },
		],
		nodes: [
			{ id: 'mac', label: 'MAC + parse', group: 'io', color: 'var(--signal)' },
			{ id: 'filter', label: 'symbol filter', group: 'fabric', color: 'var(--copper)' },
			{ id: 'book', label: 'book update', group: 'fabric', color: 'var(--copper)' },
			{ id: 'ts', label: 'hardware timestamp', group: 'fabric', color: 'var(--copper)' },
			{ id: 'dma', label: 'DMA to host', group: 'out', color: 'var(--chart-3)' },
		],
		edges: [
			{ from: 'mac', to: 'filter', label: 'header bits' },
			{ from: 'filter', to: 'book', label: 'kept messages' },
			{ from: 'book', to: 'ts' },
			{ from: 'ts', to: 'dma', label: 'only if wanted' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={420}
	caption="The stages run in parallel across messages: while one message is being parsed, the one ahead is being filtered and the one ahead of that is updating the book. A fixed pipeline gives a fixed latency, and the host is touched only for the messages that survive the filter."
/>
