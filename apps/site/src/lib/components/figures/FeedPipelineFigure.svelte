<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The feed handler, as a flow. Two multicast lines carry the same messages; the
	 * handler arbitrates by sequence number, decodes the winner, updates the book,
	 * and serves the strategy. A gap is routed to a replay request, not served.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'lines', label: 'Multicast lines' },
			{ id: 'arb', label: 'Arbitrate' },
			{ id: 'build', label: 'Build' },
			{ id: 'serve', label: 'Serve' },
		],
		nodes: [
			{ id: 'a', label: 'line A', group: 'lines', color: 'var(--chart-2)' },
			{ id: 'b', label: 'line B', group: 'lines', color: 'var(--chart-3)' },
			{ id: 'seq', label: 'take next sequence', group: 'arb', color: 'var(--signal)' },
			{ id: 'decode', label: 'decode message', group: 'build', color: 'var(--copper)' },
			{ id: 'book', label: 'update book', group: 'build', color: 'var(--copper)' },
			{ id: 'strategy', label: 'strategy reads book', group: 'serve', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'a', to: 'seq', label: 'first copy wins' },
			{ from: 'b', to: 'seq', label: 'duplicate dropped' },
			{ from: 'seq', to: 'decode' },
			{ from: 'decode', to: 'book' },
			{ from: 'book', to: 'strategy' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={300}
	caption="The two lines carry the same messages, so the handler takes whichever copy has the next sequence number, not whichever arrives first. A gap is a signal to replay, and the strategy keeps reading the last good book until the gap is closed."
/>
