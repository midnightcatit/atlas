<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The hand-off between the two threads, as a flow. The producer writes the
	 * message and then publishes the cursor with a release; the consumer loads the
	 * cursor with an acquire and only then reads the message. The release and the
	 * acquire are what make the body visible, not the counter alone.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'p', label: 'Producer' },
			{ id: 'buf', label: 'Ring' },
			{ id: 'c', label: 'Consumer' },
		],
		nodes: [
			{ id: 'work', label: 'write message into slot', group: 'p', color: 'var(--copper)' },
			{ id: 'pub', label: 'store write + 1 (release)', group: 'p', color: 'var(--copper)' },
			{ id: 'slots', label: 'slot[write & mask]', group: 'buf', color: 'var(--chart-2)' },
			{ id: 'acq', label: 'load write (acquire)', group: 'c', color: 'var(--signal)' },
			{ id: 'read', label: 'read message from slot', group: 'c', color: 'var(--signal)' },
			{ id: 'free', label: 'store read + 1', group: 'c', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'work', to: 'slots', label: 'fill' },
			{ from: 'pub', to: 'acq', label: 'release to acquire' },
			{ from: 'acq', to: 'read', label: 'then' },
			{ from: 'read', to: 'free', label: 'then' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={440}
	caption="The release on the producer's cursor store and the acquire on the consumer's cursor load form a synchronizes-with edge. Once the consumer sees the new cursor value, the message body written before it is guaranteed visible too."
/>
