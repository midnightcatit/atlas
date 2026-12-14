<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A ripple-carry adder, as a flow diagram: full adders chained carry to carry,
	 * so the delay grows in a straight line with the width. One engine, like every
	 * other diagram in the site.
	 */
	const graph: FlowGraph = {
		groups: [{ id: 'chain', label: 'Ripple carry' }],
		nodes: [
			{ id: 'cin', label: 'Cin', group: 'chain', color: 'var(--copper)' },
			{ id: 'fa0', label: 'FA 0', group: 'chain', color: 'var(--chart-3)' },
			{ id: 'fa1', label: 'FA 1', group: 'chain', color: 'var(--chart-3)' },
			{ id: 'fa2', label: 'FA 2', group: 'chain', color: 'var(--chart-3)' },
			{ id: 'fa3', label: 'FA 3', group: 'chain', color: 'var(--chart-3)' },
			{ id: 'cout', label: 'Cout', group: 'chain', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'cin', to: 'fa0', label: 'c0' },
			{ from: 'fa0', to: 'fa1', label: 'c1' },
			{ from: 'fa1', to: 'fa2', label: 'c2' },
			{ from: 'fa2', to: 'fa3', label: 'c3' },
			{ from: 'fa3', to: 'cout', label: 'carry' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="A carry that has to reach the top bit costs a full-adder delay per stage. At sixty-four bits that is sixty-four delays deep, which is the problem carry-lookahead exists to solve."
/>
