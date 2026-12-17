<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The same three operator chain, drawn twice: run as three separate passes over
	 * memory, and run as one fused operation. The unfused chain writes and reads the
	 * intermediate tensors between steps; the fused one keeps them on the chip.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'unfused', label: 'three operations: memory between each' },
			{ id: 'fused', label: 'one fused operation: memory once' },
		],
		nodes: [
			{ id: 'in1', label: 'input', group: 'unfused', color: 'var(--chart-2)' },
			{ id: 'conv', label: 'conv2d', group: 'unfused', color: 'var(--chart-3)' },
			{ id: 'bias', label: 'bias add', group: 'unfused', color: 'var(--chart-3)' },
			{ id: 'act', label: 'activation', group: 'unfused', color: 'var(--chart-3)' },
			{ id: 'out1', label: 'output', group: 'unfused', color: 'var(--chart-1)' },
			{ id: 'in2', label: 'input', group: 'fused', color: 'var(--chart-2)' },
			{
				id: 'fused',
				label: 'conv + bias + activation, one pass',
				group: 'fused',
				color: 'var(--chart-1)',
			},
			{ id: 'out2', label: 'output', group: 'fused', color: 'var(--chart-1)' },
		],
		edges: [
			{ from: 'in1', to: 'conv' },
			{ from: 'conv', to: 'bias', label: 'write, read' },
			{ from: 'bias', to: 'act', label: 'write, read' },
			{ from: 'act', to: 'out1' },
			{ from: 'in2', to: 'fused' },
			{ from: 'fused', to: 'out2' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={500}
	caption="Fusion does not reduce the arithmetic. It removes the trips to memory between steps: in the unfused chain the intermediate tensor is written out and read back at each edge, and in the fused operation it never leaves the chip. Since a trip to memory costs far more than the math it wraps, the saving is real."
/>
