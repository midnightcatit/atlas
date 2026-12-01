<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A handover, step by step. The phone measures the neighbouring cells and reports;
	 * the source base station decides; the target is prepared over the network; the
	 * phone is told to move and reconnects with a random access; and the core is told
	 * to send the data down the new path. The interruption is the gap between leaving
	 * the old cell and being ready on the new one.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'source', label: 'Source cell' },
			{ id: 'net', label: 'Network signalling' },
			{ id: 'target', label: 'Target cell' },
			{ id: 'core', label: 'Core' },
		],
		nodes: [
			{ id: 'meas', label: 'phone reports neighbour measurements', group: 'source', color: 'var(--signal)' },
			{ id: 'decide', label: 'source decides to hand over', group: 'source', color: 'var(--clock)' },
			{ id: 'request', label: 'handover request to target', group: 'net', color: 'var(--copper)' },
			{ id: 'prepare', label: 'target prepares resources', group: 'target', color: 'var(--signal)' },
			{ id: 'reconfig', label: 'phone told to move (RRC)', group: 'target', color: 'var(--clock)' },
			{ id: 'rach', label: 'random access on target', group: 'target', color: 'var(--chart-6)' },
			{ id: 'switch', label: 'core path switch', group: 'core', color: 'var(--chart-2)' },
		],
		edges: [
			{ from: 'meas', to: 'decide' },
			{ from: 'decide', to: 'request' },
			{ from: 'request', to: 'prepare' },
			{ from: 'prepare', to: 'reconfig', label: 'accepted' },
			{ from: 'reconfig', to: 'rach' },
			{ from: 'rach', to: 'switch' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={300}
	caption="The phone is off the air between the moment it leaves the old cell and the moment it is ready on the new one. In a well-tuned network that gap is tens of milliseconds; in a bad one it is a dropped call. It is the same shape of problem as WiFi roaming, done on purpose rather than by chance."
/>
