<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * How a property test runs. A generator makes an input, the property checks it,
	 * and a pass moves on to the next input. A failure does not stop at the first
	 * bad input: it shrinks the input toward the smallest one that still fails, so
	 * the report is a minimal counterexample instead of a hundred random bytes.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'gen', label: 'generate' },
			{ id: 'check', label: 'check' },
			{ id: 'out', label: 'result' },
			{ id: 'shrink', label: 'reduce' },
		],
		nodes: [
			{ id: 'input', label: 'random input', group: 'gen', color: 'var(--signal)' },
			{ id: 'prop', label: 'property holds?', group: 'check', color: 'var(--copper)' },
			{ id: 'pass', label: 'pass, next input', group: 'out', color: 'var(--chart-4)' },
			{ id: 'fail', label: 'fail', group: 'out', color: 'var(--chart-7)' },
			{ id: 'shrink', label: 'shrink the input', group: 'shrink', color: 'var(--chart-2)' },
			{ id: 'min', label: 'minimal counterexample', group: 'shrink', color: 'var(--chart-2)' },
		],
		edges: [
			{ from: 'input', to: 'prop' },
			{ from: 'prop', to: 'pass', label: 'yes' },
			{ from: 'prop', to: 'fail', label: 'no' },
			{ from: 'fail', to: 'shrink' },
			{ from: 'shrink', to: 'min' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={320}
	caption="A pass goes back for another input, so the loop covers many cases. A failure goes down the reduce column, where the failing input is shrunk step by step to the smallest one that still fails. The shrinking is what turns a property result from a wall of random data into a bug report you can read."
/>
