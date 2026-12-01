<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The pre-trade risk path. An order passes every check before it leaves; any one
	 * of them can reject it. The kill switch sits behind the checks as the last line
	 * of defense.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'order', label: 'Order in' },
			{ id: 'checks', label: 'Pre-trade checks' },
			{ id: 'out', label: 'Out' },
		],
		nodes: [
			{ id: 'order', label: 'new order', group: 'order', color: 'var(--chart-3)' },
			{ id: 'band', label: 'price band', group: 'checks', color: 'var(--chart-1)' },
			{ id: 'size', label: 'size limit', group: 'checks', color: 'var(--chart-1)' },
			{ id: 'position', label: 'position limit', group: 'checks', color: 'var(--chart-1)' },
			{ id: 'credit', label: 'credit check', group: 'checks', color: 'var(--chart-1)' },
			{ id: 'rate', label: 'rate limit', group: 'checks', color: 'var(--chart-1)' },
			{ id: 'venue', label: 'to venue', group: 'out', color: 'var(--chart-4)' },
			{ id: 'kill', label: 'kill switch', group: 'out', color: 'var(--copper)' },
			{ id: 'reject', label: 'reject', group: 'out', color: 'var(--chart-5)' },
		],
		edges: [
			{ from: 'order', to: 'band' },
			{ from: 'band', to: 'size' },
			{ from: 'size', to: 'position' },
			{ from: 'position', to: 'credit' },
			{ from: 'credit', to: 'rate' },
			{ from: 'rate', to: 'venue', label: 'pass' },
			{ from: 'band', to: 'reject', label: 'fail' },
			{ from: 'kill', to: 'reject', label: 'cancel all' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={340}
	caption="Every check must pass before an order leaves. The price band catches a fat finger, the size limit catches a decimal slip, the position limit caps exposure, and the credit check caps buying power. The kill switch cancels all working orders and stops new ones in one action, and it is the last line of defense, so it has to be fast and impossible to bypass."
/>
