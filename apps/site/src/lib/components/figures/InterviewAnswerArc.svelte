<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The shape every answer on the drill page takes: name the problem, the
	 * constraint, the decision, and the trade-off, and let the result follow. A
	 * number is only given when it can be sourced; otherwise the direction is the
	 * honest answer, because mechanism and direction are always defensible.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'arc', label: 'the shape of an answer' },
			{ id: 'rule', label: 'the rule for numbers' },
		],
		nodes: [
			{ id: 'problem', label: 'the problem, in one line', group: 'arc', color: 'var(--chart-2)' },
			{ id: 'constraint', label: 'the constraint that forced a choice', group: 'arc', color: 'var(--chart-3)' },
			{ id: 'decision', label: 'the decision you made', group: 'arc', color: 'var(--chart-1)' },
			{ id: 'tradeoff', label: 'the trade-off you accepted', group: 'arc', color: 'var(--chart-5)' },
			{ id: 'result', label: 'the result: mechanism before number', group: 'arc', color: 'var(--chart-6)' },
			{ id: 'source', label: 'a figure you can source, or a direction you can defend', group: 'rule', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'problem', to: 'constraint' },
			{ from: 'constraint', to: 'decision' },
			{ from: 'decision', to: 'tradeoff' },
			{ from: 'tradeoff', to: 'result' },
			{ from: 'result', to: 'source' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={520}
	caption="The shape every answer on this page takes. Start with the problem in one line, name the constraint that forced a choice, say the decision and the trade-off it accepted, and let the result follow. When a number is asked for, give one only if you can source it, and otherwise give the direction: mechanism and direction are always defensible, while a figure you cannot trace is not."
/>
