<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The matching path: an order in, a total order from the sequencer, the matcher
	 * crossing it against the book, trades out, and the changes on the feed.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'entry', label: 'Order entry' },
			{ id: 'core', label: 'Matching core' },
			{ id: 'events', label: 'Events out' },
		],
		nodes: [
			{ id: 'client', label: 'client order', group: 'entry', color: 'var(--chart-3)' },
			{ id: 'gateway', label: 'gateway', group: 'entry', color: 'var(--chart-2)' },
			{ id: 'seq', label: 'sequencer', group: 'core', color: 'var(--signal)' },
			{ id: 'match', label: 'matcher', group: 'core', color: 'var(--chart-4)' },
			{ id: 'book', label: 'order book', group: 'core', color: 'var(--chart-1)' },
			{ id: 'trades', label: 'trades', group: 'events', color: 'var(--copper)' },
			{ id: 'feed', label: 'feed', group: 'events', color: 'var(--steel)' },
		],
		edges: [
			{ from: 'client', to: 'gateway' },
			{ from: 'gateway', to: 'seq', label: 'assign sequence' },
			{ from: 'seq', to: 'match', label: 'one at a time' },
			{ from: 'match', to: 'book', label: 'rest or remove' },
			{ from: 'match', to: 'trades', label: 'fill' },
			{ from: 'trades', to: 'feed' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={420}
	caption="The matcher processes one message at a time, in the sequence the sequencer assigned. That serial step is what makes the output deterministic: the same input sequence produces the same trades and the same book on every machine, which is what lets every participant hold a perfect replica."
/>
