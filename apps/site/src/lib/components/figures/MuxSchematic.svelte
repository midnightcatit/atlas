<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A 4:1 multiplexer, as a flow diagram. Feed the data lines a truth table's
	 * answer column and the select lines are the inputs, which is what a lookup
	 * table is.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'data', label: 'Data' },
			{ id: 'mux', label: 'Select' },
		],
		nodes: [
			{ id: 'd0', label: 'D0', group: 'data', color: 'var(--chart-2)' },
			{ id: 'd1', label: 'D1', group: 'data', color: 'var(--chart-2)' },
			{ id: 'd2', label: 'D2', group: 'data', color: 'var(--chart-2)' },
			{ id: 'd3', label: 'D3', group: 'data', color: 'var(--chart-2)' },
			{ id: 'sel', label: 'S1 S0', group: 'data', color: 'var(--clock)' },
			{ id: 'mux', label: '4:1 mux', group: 'mux', color: 'var(--signal)' },
			{ id: 'y', label: 'Y', group: 'mux', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'd0', to: 'mux' },
			{ from: 'd1', to: 'mux' },
			{ from: 'd2', to: 'mux' },
			{ from: 'd3', to: 'mux' },
			{ from: 'sel', to: 'mux', label: 'select' },
			{ from: 'mux', to: 'y' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={440}
	caption="Four data lines, two address bits, one output. A four-input LUT in an FPGA is exactly this mux over a small memory."
/>
