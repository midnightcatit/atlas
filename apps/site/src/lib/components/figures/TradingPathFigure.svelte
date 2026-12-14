<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The end-to-end path, as a flow. The exchange publishes market data; your
	 * system receives, decodes, updates the book, decides, and encodes an order;
	 * the exchange matches it. The two ends are the exchange's, and everything in
	 * the middle is the budget you own.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'ex1', label: 'Exchange (data)' },
			{ id: 'sys', label: 'Your system' },
			{ id: 'ex2', label: 'Exchange (order)' },
		],
		nodes: [
			{ id: 'pub', label: 'publish multicast', group: 'ex1', color: 'var(--steel)' },
			{ id: 'nic', label: 'NIC receive', group: 'sys', color: 'var(--signal)' },
			{ id: 'decode', label: 'feed handler decode', group: 'sys', color: 'var(--copper)' },
			{ id: 'decide', label: 'book + strategy', group: 'sys', color: 'var(--copper)' },
			{ id: 'risk', label: 'risk check', group: 'sys', color: 'var(--chart-6)' },
			{ id: 'encode', label: 'gateway encode', group: 'sys', color: 'var(--copper)' },
			{ id: 'match', label: 'match', group: 'ex2', color: 'var(--steel)' },
		],
		edges: [
			{ from: 'pub', to: 'nic', label: 'wire' },
			{ from: 'nic', to: 'decode' },
			{ from: 'decode', to: 'decide' },
			{ from: 'decide', to: 'risk' },
			{ from: 'risk', to: 'encode' },
			{ from: 'encode', to: 'match', label: 'wire' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={440}
	caption="The two ends belong to the exchange, and their latency is not yours to change. The middle is the tick-to-trade budget you own: receive, decode, decide, check, and encode, each with a target and a histogram."
/>
