<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * How a BLE link forms and runs. A peripheral advertises on three channels, a
	 * central scans and answers with a connection request, and from then on the
	 * central polls on a fixed schedule called the connection interval while the
	 * peripheral replies in each event. The schedule, not the data, is what sets the
	 * latency.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'disc', label: 'Discovery' },
			{ id: 'conn', label: 'Connected' },
			{ id: 'skip', label: 'Power saving' },
		],
		nodes: [
			{ id: 'adv', label: 'peripheral advertises (ch 37, 38, 39)', group: 'disc', color: 'var(--chart-6)' },
			{ id: 'scan', label: 'central scans', group: 'disc', color: 'var(--signal)' },
			{ id: 'req', label: 'connection request', group: 'disc', color: 'var(--clock)' },
			{ id: 'poll', label: 'central polls each event', group: 'conn', color: 'var(--signal)' },
			{ id: 'reply', label: 'peripheral replies', group: 'conn', color: 'var(--copper)' },
			{ id: 'data', label: 'data exchanged', group: 'conn', color: 'var(--chart-2)' },
			{ id: 'latency', label: 'slave latency skips events', group: 'skip', color: 'var(--chart-7)' },
		],
		edges: [
			{ from: 'adv', to: 'scan', label: 'heard' },
			{ from: 'scan', to: 'req' },
			{ from: 'req', to: 'poll', label: 'connected' },
			{ from: 'poll', to: 'reply' },
			{ from: 'reply', to: 'data' },
			{ from: 'data', to: 'latency', label: 'idle' },
			{ from: 'latency', to: 'poll', label: 'next interval' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="Advertising is a broadcast on three channels; the connection is a private, scheduled conversation on the rest. The central keeps the clock, and the peripheral wakes for each connection event it is allowed to skip or answer. Everything about the link's latency comes from that schedule."
/>
