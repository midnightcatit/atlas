<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Encapsulation, as a flow diagram: application bytes, wrapped by a UDP header,
	 * wrapped by an IP header, wrapped by an Ethernet header, and handed to the wire.
	 * Each layer is one problem solved, and one header of tax.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'app', label: 'application' },
			{ id: 'udp', label: 'transport (UDP)' },
			{ id: 'ip', label: 'internet (IPv4)' },
			{ id: 'eth', label: 'link (Ethernet)' },
		],
		nodes: [
			{ id: 'payload', label: 'payload (your message)', group: 'app', color: 'var(--chart-1)' },
			{ id: 'udph', label: 'UDP header, 8 bytes (ports, length, checksum)', group: 'udp', color: 'var(--chart-3)' },
			{ id: 'iph', label: 'IP header, 20 bytes (addresses, TTL, protocol)', group: 'ip', color: 'var(--chart-2)' },
			{ id: 'ethh', label: 'Ethernet header, 14 bytes (MACs) + FCS', group: 'eth', color: 'var(--chart-8)' },
			{ id: 'wire', label: 'on the wire', group: 'eth', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'payload', to: 'udph', label: 'wrap' },
			{ from: 'udph', to: 'iph', label: 'wrap' },
			{ from: 'iph', to: 'ethh', label: 'wrap' },
			{ from: 'ethh', to: 'wire' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={400}
	caption="Bottom of the stack outwards. A small message pays 42 bytes of header before a single byte of payload reaches the wire, which is why feed protocols pack many messages into one packet."
/>
