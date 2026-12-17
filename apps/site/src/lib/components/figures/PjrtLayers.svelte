<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * PJRT as a stack: the framework on top, one stable interface in the middle,
	 * and a plugin per device underneath. The framework never learns which chip is
	 * below the line; the plugin is the only piece that knows the hardware.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'fw', label: 'framework' },
			{ id: 'pjrt', label: 'PJRT: one interface' },
			{ id: 'plugins', label: 'plugins: one per device' },
			{ id: 'devices', label: 'hardware' },
		],
		nodes: [
			{
				id: 'framework',
				label: 'framework code (a graph, then a compiled program)',
				group: 'fw',
				color: 'var(--chart-2)',
			},
			{
				id: 'client',
				label: 'PjRtClient: owns the conversation',
				group: 'pjrt',
				color: 'var(--chart-3)',
			},
			{
				id: 'abi',
				label: 'PJRT C API: a stable, versioned boundary',
				group: 'pjrt',
				color: 'var(--chart-1)',
			},
			{ id: 'gpu', label: 'GPU plugin', group: 'plugins', color: 'var(--chart-5)' },
			{ id: 'tpu', label: 'TPU plugin', group: 'plugins', color: 'var(--chart-6)' },
			{ id: 'cpu', label: 'CPU plugin', group: 'plugins', color: 'var(--chart-8)' },
			{ id: 'devgpu', label: 'GPU', group: 'devices', color: 'var(--copper)' },
			{ id: 'devtpu', label: 'TPU', group: 'devices', color: 'var(--copper)' },
			{ id: 'devcpu', label: 'CPU', group: 'devices', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'framework', to: 'client' },
			{ from: 'client', to: 'abi' },
			{ from: 'abi', to: 'gpu' },
			{ from: 'abi', to: 'tpu' },
			{ from: 'abi', to: 'cpu' },
			{ from: 'gpu', to: 'devgpu' },
			{ from: 'tpu', to: 'devtpu' },
			{ from: 'cpu', to: 'devcpu' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={540}
	caption="The framework depends on the interface and not on any chip; each chip depends on the interface and not on any framework. Add a new accelerator and the work is one plugin behind the line, not a change to every framework above it. One interface with many backends is the same shape as a database driver or a socket."
/>
