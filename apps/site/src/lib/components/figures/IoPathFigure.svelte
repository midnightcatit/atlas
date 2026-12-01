<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The I/O path, as a flow diagram: a program calls into the kernel and the
	 * kernel walks a fixed chain of layers before anything touches hardware.
	 */
	const graph: FlowGraph = {
		groups: [{ id: 'path', label: 'The I/O path' }],
		nodes: [
			{ id: 'app', label: 'application', group: 'path', color: 'var(--chart-3)' },
			{ id: 'syscall', label: 'syscall', group: 'path', color: 'var(--chart-2)' },
			{ id: 'vfs', label: 'VFS', group: 'path', color: 'var(--chart-2)' },
			{ id: 'block', label: 'block layer', group: 'path', color: 'var(--chart-2)' },
			{ id: 'driver', label: 'driver', group: 'path', color: 'var(--chart-5)' },
			{ id: 'device', label: 'controller and device', group: 'path', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'app', to: 'syscall' },
			{ from: 'syscall', to: 'vfs' },
			{ from: 'vfs', to: 'block' },
			{ from: 'block', to: 'driver' },
			{ from: 'driver', to: 'device', label: 'tens of µs to ms' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={200}
	caption="Each stage above the device is cheap, and the device is the whole cost. The one software piece that matters is the page cache, because a read that hits it never reaches the device."
/>
