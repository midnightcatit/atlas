<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A query plan, as a flow diagram: SQL text goes in, the parser turns it into a
	 * tree, the planner picks access paths and joins by estimated cost, and the
	 * executor walks the chosen plan to produce rows. The plan is the middle of the
	 * story and the part you can read with EXPLAIN.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'input', label: 'Statement' },
			{ id: 'plan', label: 'Planner' },
			{ id: 'run', label: 'Executor' },
			{ id: 'out', label: 'Result' },
		],
		nodes: [
			{ id: 'sql', label: 'SELECT ... WHERE ... JOIN', group: 'input', color: 'var(--chart-3)' },
			{ id: 'ast', label: 'parse tree', group: 'input', color: 'var(--chart-6)' },
			{ id: 'rewrite', label: 'rewrite, statistics', group: 'plan', color: 'var(--chart-2)' },
			{ id: 'cost', label: 'choose access path and join order', group: 'plan', color: 'var(--signal)' },
			{ id: 'scan', label: 'index scan on a b-tree', group: 'run', color: 'var(--chart-1)' },
			{ id: 'join', label: 'join, filter, sort', group: 'run', color: 'var(--chart-4)' },
			{ id: 'rows', label: 'rows to the client', group: 'out', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'sql', to: 'ast' },
			{ from: 'ast', to: 'rewrite', label: 'semantics' },
			{ from: 'rewrite', to: 'cost', label: 'estimate rows' },
			{ from: 'cost', to: 'scan', label: 'chosen plan' },
			{ from: 'scan', to: 'join' },
			{ from: 'join', to: 'rows' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={340}
	caption="You write what you want; the planner decides how to get it, using statistics and a cost model. The same query can be fast or slow depending on that choice, which is why the plan, not the SQL text, is what you tune. EXPLAIN prints the chosen plan and its estimated cost."
/>
