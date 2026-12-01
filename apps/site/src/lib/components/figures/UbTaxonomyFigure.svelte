<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Undefined behaviour, as a flow diagram: a handful of rules a program can break,
	 * the compiler's assumption that none of them are broken, and the single outcome
	 * that assumption licenses. The point is that UB is not a crash, it is a wrong
	 * assumption the optimizer was allowed to make.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'break', label: 'rules that can break' },
			{ id: 'assume', label: 'what the compiler may assume' },
			{ id: 'out', label: 'result' },
		],
		nodes: [
			{ id: 'oob', label: 'out-of-bounds access', group: 'break', color: 'var(--chart-5)' },
			{ id: 'uaf', label: 'use after free', group: 'break', color: 'var(--chart-5)' },
			{ id: 'ovf', label: 'signed overflow', group: 'break', color: 'var(--chart-5)' },
			{ id: 'race', label: 'data race', group: 'break', color: 'var(--chart-5)' },
			{ id: 'assume', label: 'none of these ever happens', group: 'assume', color: 'var(--clock)' },
			{ id: 'prune', label: 'remove checks, reorder, delete code', group: 'assume', color: 'var(--clock)' },
			{ id: 'any', label: 'anything, including the program you meant', group: 'out', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'oob', to: 'assume' },
			{ from: 'uaf', to: 'assume' },
			{ from: 'ovf', to: 'assume' },
			{ from: 'race', to: 'assume' },
			{ from: 'assume', to: 'prune' },
			{ from: 'prune', to: 'any' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={330}
	caption="Undefined behaviour is a license, not an event. Break a rule and the optimizer's assumption that you did not is false, which makes every optimization built on it unsound. The output is not wrong, it is meaningless."
/>
