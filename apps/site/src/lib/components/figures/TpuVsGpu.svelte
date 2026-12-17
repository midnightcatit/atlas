<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Two accelerator models behind one interface. The TPU is a systolic array of
	 * multiply-and-add units with a fast interconnect for collectives; the GPU is
	 * many small general processors with a large kernel ecosystem. Both satisfy the
	 * same PJRT plugin contract, so the framework above sees no difference.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'tpu', label: 'TPU: shaped for matrix math' },
			{ id: 'gpu', label: 'GPU: shaped for generality' },
			{ id: 'iface', label: 'one plugin contract, both sides' },
		],
		nodes: [
			{
				id: 'sysarr',
				label: 'systolic array: multiply and add in a grid',
				group: 'tpu',
				color: 'var(--chart-3)',
			},
			{
				id: 'icn',
				label: 'fast interconnect for collectives',
				group: 'tpu',
				color: 'var(--chart-5)',
			},
			{
				id: 'sms',
				label: 'many small processors, thousands of threads',
				group: 'gpu',
				color: 'var(--chart-6)',
			},
			{
				id: 'kernels',
				label: 'a large ecosystem of tuned kernels',
				group: 'gpu',
				color: 'var(--chart-6)',
			},
			{
				id: 'plugin',
				label: 'PJRT plugin: devices, memory spaces, compile, execute, transfer',
				group: 'iface',
				color: 'var(--chart-1)',
			},
			{
				id: 'framework',
				label: 'framework: one graph, one program, no chip-specific code',
				group: 'iface',
				color: 'var(--chart-2)',
			},
		],
		edges: [
			{ from: 'framework', to: 'plugin' },
			{ from: 'plugin', to: 'sysarr' },
			{ from: 'plugin', to: 'icn' },
			{ from: 'plugin', to: 'sms' },
			{ from: 'plugin', to: 'kernels' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={540}
	caption="A TPU and a GPU are different machines with the same interface in front of them. The TPU spends its silicon on dense matrix math, a grid that passes partial products to its neighbours, plus a fast interconnect for the collectives a split model needs. The GPU spends its area on many general processors and leans on a large kernel ecosystem. Both implement the one PJRT plugin contract, so the framework above never learns which chip it is on."
/>
