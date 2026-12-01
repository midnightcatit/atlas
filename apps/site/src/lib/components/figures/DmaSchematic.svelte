<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * DMA, as a flow diagram: a second engine moves bytes between the device and
	 * memory without the CPU touching each one.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'cpu', label: 'CPU' },
			{ id: 'io', label: 'I/O' },
		],
		nodes: [
			{ id: 'cpu', label: 'CPU', group: 'cpu', color: 'var(--chart-3)' },
			{ id: 'mem', label: 'memory', group: 'cpu', color: 'var(--chart-7)' },
			{ id: 'dma', label: 'DMA engine', group: 'io', color: 'var(--signal)' },
			{ id: 'dev', label: 'device', group: 'io', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'cpu', to: 'dma', label: 'write descriptor' },
			{ from: 'dma', to: 'dev', label: 'move data' },
			{ from: 'dev', to: 'mem', label: 'bytes, no CPU copy' },
			{ from: 'dma', to: 'cpu', label: 'interrupt when done' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={280}
	caption="Programmed I/O costs the CPU time proportional to the number of bytes; DMA costs a fixed, small setup and moves the per-byte cost onto the engine."
/>
