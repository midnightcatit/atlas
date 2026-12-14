<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The master pipeline: the whole field as one line, from a bit to a request
	 * answered by a fleet. Each group is a world, and each node is a stage that
	 * hides the ones below it. Pan and zoom to walk the line. A topic you have not
	 * met yet is a node somewhere here.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'machine', label: 'The machine' },
			{ id: 'system', label: 'The system' },
			{ id: 'net', label: 'The network' },
			{ id: 'svc', label: 'The service' },
			{ id: 'fleet', label: 'The fleet' },
		],
		nodes: [
			{ id: 'bit', label: 'bit', group: 'machine', color: 'var(--chart-1)' },
			{ id: 'gate', label: 'gate', group: 'machine', color: 'var(--chart-1)' },
			{ id: 'reg', label: 'register', group: 'machine', color: 'var(--chart-1)' },
			{ id: 'pipe', label: 'instruction pipeline', group: 'machine', color: 'var(--chart-1)' },
			{ id: 'cache', label: 'cache', group: 'machine', color: 'var(--chart-1)' },
			{ id: 'dram', label: 'DRAM', group: 'machine', color: 'var(--chart-1)' },
			{ id: 'proc', label: 'process', group: 'system', color: 'var(--chart-2)' },
			{ id: 'syscall', label: 'syscall', group: 'system', color: 'var(--chart-2)' },
			{ id: 'dev', label: 'device and I/O', group: 'system', color: 'var(--chart-2)' },
			{ id: 'nic', label: 'NIC', group: 'net', color: 'var(--chart-3)' },
			{ id: 'frame', label: 'frame', group: 'net', color: 'var(--chart-3)' },
			{ id: 'packet', label: 'packet', group: 'net', color: 'var(--chart-3)' },
			{ id: 'tcp', label: 'TCP and TLS', group: 'net', color: 'var(--chart-3)' },
			{ id: 'edge', label: 'edge and CDN', group: 'svc', color: 'var(--chart-4)' },
			{ id: 'lb', label: 'load balancer', group: 'svc', color: 'var(--chart-4)' },
			{ id: 'app', label: 'app server', group: 'svc', color: 'var(--chart-4)' },
			{ id: 'scache', label: 'cache', group: 'svc', color: 'var(--chart-4)' },
			{ id: 'db', label: 'database', group: 'svc', color: 'var(--chart-4)' },
			{ id: 'repl', label: 'replication', group: 'fleet', color: 'var(--chart-5)' },
			{ id: 'part', label: 'partitioning', group: 'fleet', color: 'var(--chart-5)' },
			{ id: 'consensus', label: 'consensus', group: 'fleet', color: 'var(--chart-5)' },
		],
		edges: [
			{ from: 'bit', to: 'gate' },
			{ from: 'gate', to: 'reg' },
			{ from: 'reg', to: 'pipe' },
			{ from: 'pipe', to: 'cache' },
			{ from: 'cache', to: 'dram' },
			{ from: 'dram', to: 'proc', label: 'OS' },
			{ from: 'proc', to: 'syscall' },
			{ from: 'syscall', to: 'dev' },
			{ from: 'dev', to: 'nic' },
			{ from: 'nic', to: 'frame' },
			{ from: 'frame', to: 'packet' },
			{ from: 'packet', to: 'tcp' },
			{ from: 'tcp', to: 'edge' },
			{ from: 'edge', to: 'lb' },
			{ from: 'lb', to: 'app' },
			{ from: 'app', to: 'scache' },
			{ from: 'scache', to: 'db' },
			{ from: 'db', to: 'repl' },
			{ from: 'repl', to: 'part' },
			{ from: 'part', to: 'consensus' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={440}
	caption="One line, five worlds. The machine turns voltages into instructions, the system turns the machine into processes, the network turns bytes into packets, the service turns packets into answers, and the fleet turns many machines into one store. Every stage hides the ones before it, so every stage is a layer and a trade. Find a new topic on this line and you know what it hides, what it costs, and what it depends on."
/>
