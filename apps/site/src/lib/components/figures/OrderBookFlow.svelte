<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The order book loop: orders in through a gateway, a total order assigned by a
	 * sequencer, the book updated, matches producing trades, and the changes
	 * published on the market data feed back to every participant.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'in', label: 'Order entry' },
			{ id: 'core', label: 'Exchange core' },
			{ id: 'out', label: 'Market data' },
		],
		nodes: [
			{ id: 'gateway', label: 'gateway', group: 'in', color: 'var(--chart-2)' },
			{ id: 'seq', label: 'sequencer', group: 'core', color: 'var(--signal)' },
			{ id: 'book', label: 'order book', group: 'core', color: 'var(--chart-1)' },
			{ id: 'match', label: 'matcher', group: 'core', color: 'var(--chart-4)' },
			{ id: 'feed', label: 'feed', group: 'out', color: 'var(--copper)' },
			{ id: 'firms', label: 'participants', group: 'out', color: 'var(--steel)' },
		],
		edges: [
			{ from: 'gateway', to: 'seq', label: 'new order' },
			{ from: 'seq', to: 'book', label: 'ordered' },
			{ from: 'book', to: 'match', label: 'cross?' },
			{ from: 'match', to: 'feed', label: 'add, cancel, trade' },
			{ from: 'feed', to: 'firms', label: 'broadcast' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={260}
	caption="Every participant keeps a copy of the book, rebuilt from the same ordered feed. The sequencer is what makes that possible: it puts all the incoming messages in one total order, so every replica applies the same changes in the same sequence and lands on the same book."
/>
