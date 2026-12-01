<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The four places work can run, as a block diagram. Each has a natural shape:
	 * the CPU for irregular, branchy work; the SmartNIC for simple parsing and
	 * steering near the wire; the FPGA for a fixed deterministic pipeline; the GPU
	 * for the same operation over a large array.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'cpu', label: 'CPU' },
			{ id: 'nic', label: 'SmartNIC' },
			{ id: 'fpga', label: 'FPGA' },
			{ id: 'gpu', label: 'GPU' },
		],
		nodes: [
			{ id: 'c1', label: 'irregular, branchy work', group: 'cpu', color: 'var(--chart-2)' },
			{ id: 'c2', label: 'changes often, easy to edit', group: 'cpu', color: 'var(--chart-2)' },
			{ id: 'n1', label: 'parse and filter near the wire', group: 'nic', color: 'var(--signal)' },
			{ id: 'n2', label: 'hardware timestamps', group: 'nic', color: 'var(--signal)' },
			{ id: 'f1', label: 'fixed pipeline over a stream', group: 'fpga', color: 'var(--copper)' },
			{ id: 'f2', label: 'deterministic per-message latency', group: 'fpga', color: 'var(--copper)' },
			{ id: 'g1', label: 'same op over a large array', group: 'gpu', color: 'var(--chart-3)' },
			{ id: 'g2', label: 'throughput, needs a batch', group: 'gpu', color: 'var(--chart-3)' },
		],
		edges: [
			{ from: 'n1', to: 'f1', label: 'offload deeper' },
			{ from: 'f1', to: 'g2', label: 'different trade' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={340}
	caption="Pick by the shape of the work and the constraint you are under. The CPU stays the most flexible; the SmartNIC offloads the simple part cheaply; the FPGA gives fixed latency for a fixed pipeline; the GPU wins on throughput when the work batches."
/>
