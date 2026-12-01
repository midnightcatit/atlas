<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The kernel receive path, as a flow diagram: the NIC DMAs a packet into a host
	 * ring, the driver and NAPI pull it, IP and TCP or UDP inspect it, a hash finds
	 * the socket, the payload is copied into the socket buffer, the application is
	 * woken, and recv copies it out. Every stage above the DMA is software that runs
	 * per packet.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'hw', label: 'hardware' },
			{ id: 'drv', label: 'driver' },
			{ id: 'proto', label: 'protocol' },
			{ id: 'app', label: 'application' },
		],
		nodes: [
			{ id: 'nic', label: 'NIC receives a frame', group: 'hw', color: 'var(--copper)' },
			{ id: 'dma', label: 'DMA into a host ring (no CPU copy)', group: 'hw', color: 'var(--signal)' },
			{ id: 'intr', label: 'interrupt, then NAPI polls a batch', group: 'drv', color: 'var(--chart-3)' },
			{ id: 'ip', label: 'IP checks, route, TTL', group: 'proto', color: 'var(--chart-2)' },
			{ id: 'l4', label: 'TCP or UDP, sequence and checksum', group: 'proto', color: 'var(--chart-2)' },
			{ id: 'hash', label: 'hash the four-tuple to a socket', group: 'proto', color: 'var(--chart-2)' },
			{ id: 'queue', label: 'copy into the socket buffer', group: 'proto', color: 'var(--chart-5)' },
			{ id: 'wake', label: 'wake the waiting thread', group: 'app', color: 'var(--chart-1)' },
			{ id: 'recv', label: 'recv copies into the app buffer', group: 'app', color: 'var(--chart-5)' },
		],
		edges: [
			{ from: 'nic', to: 'dma' },
			{ from: 'dma', to: 'intr' },
			{ from: 'intr', to: 'ip' },
			{ from: 'ip', to: 'l4' },
			{ from: 'l4', to: 'hash' },
			{ from: 'hash', to: 'queue' },
			{ from: 'queue', to: 'wake' },
			{ from: 'wake', to: 'recv', label: 'second copy' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={520}
	caption="Only the DMA is free of per-packet software. The rest is branches and memory touches in the kernel, and the two boxes highlighted in copper are the copies that kernel bypass exists to remove."
/>
