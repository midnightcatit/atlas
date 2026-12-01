<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Happens-before, as a flow diagram: thread A does its work and then publishes a
	 * flag with a release store; thread B observes the flag with an acquire load and
	 * only then reads the payload. The release and the acquire are the pair that
	 * turns "happened earlier in A" into "visible in B".
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'a', label: 'thread A (producer)' },
			{ id: 'sync', label: 'the pairing' },
			{ id: 'b', label: 'thread B (consumer)' },
		],
		nodes: [
			{ id: 'write', label: 'write payload', group: 'a', color: 'var(--chart-3)' },
			{ id: 'release', label: 'release store flag = 1', group: 'a', color: 'var(--copper)' },
			{ id: 'link', label: 'release / acquire', group: 'sync', color: 'var(--signal)' },
			{ id: 'acquire', label: 'acquire load flag == 1', group: 'b', color: 'var(--copper)' },
			{ id: 'read', label: 'read payload', group: 'b', color: 'var(--chart-3)' },
		],
		edges: [
			{ from: 'write', to: 'release', label: 'happens-before in A' },
			{ from: 'release', to: 'link' },
			{ from: 'link', to: 'acquire' },
			{ from: 'acquire', to: 'read', label: 'sees A writes' },
			{ from: 'write', to: 'read', label: 'now ordered' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={360}
	caption="Release and acquire are one mechanism seen from two sides. The release publishes everything written before it; the acquire that observes it makes all of that visible. A mutex is the same pairing wrapped around a critical section."
/>
