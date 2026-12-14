<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The order lifecycle as a state flow. An order is sent, acknowledged, then
	 * rests, partially fills, and finally either fills or is cancelled or rejected.
	 * The window between sending and the ack is the uncertain one.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'sent', label: 'Sent' },
			{ id: 'working', label: 'Working' },
			{ id: 'done', label: 'Terminal' },
		],
		nodes: [
			{ id: 'new', label: 'new', group: 'sent', color: 'var(--chart-2)' },
			{ id: 'live', label: 'live', group: 'working', color: 'var(--chart-1)' },
			{ id: 'partial', label: 'partially filled', group: 'working', color: 'var(--chart-4)' },
			{ id: 'filled', label: 'filled', group: 'done', color: 'var(--chart-4)' },
			{ id: 'cancelled', label: 'cancelled', group: 'done', color: 'var(--steel)' },
			{ id: 'rejected', label: 'rejected', group: 'done', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'new', to: 'live', label: 'acked' },
			{ from: 'new', to: 'rejected', label: 'rejected' },
			{ from: 'live', to: 'partial', label: 'partial fill' },
			{ from: 'partial', to: 'filled', label: 'rest fills' },
			{ from: 'live', to: 'filled', label: 'full fill' },
			{ from: 'live', to: 'cancelled', label: 'cancel' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={440}
	caption="Between sending an order and its ack, the order is in flight and its state is uncertain: it may or may not be live at the venue. A system that assumes it is not can send a second order and double its position. Track the state, and reconcile on any timeout rather than guessing."
/>
