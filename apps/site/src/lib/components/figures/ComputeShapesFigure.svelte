<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The three compute shapes, what you own on each, and where each fits. The line
	 * from top to bottom is the line from most control to least, and the work you
	 * keep and the work you hand over move together.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'shape', label: 'Shape' },
			{ id: 'own', label: 'You own' },
			{ id: 'use', label: 'Fits' },
		],
		nodes: [
			{ id: 'vm', label: 'virtual machine', group: 'shape', color: 'var(--chart-1)' },
			{ id: 'ct', label: 'container', group: 'shape', color: 'var(--chart-2)' },
			{ id: 'fn', label: 'serverless function', group: 'shape', color: 'var(--chart-4)' },
			{ id: 'o1', label: 'OS, runtime, app, patching', group: 'own', color: 'var(--copper)' },
			{ id: 'o2', label: 'image, dependencies, replica count', group: 'own', color: 'var(--copper)' },
			{ id: 'o3', label: 'one handler and its config', group: 'own', color: 'var(--copper)' },
			{ id: 'u1', label: 'a tuned, long-running, stateful service', group: 'use', color: 'var(--steel)' },
			{ id: 'u2', label: 'a repeatable app packed with its runtime', group: 'use', color: 'var(--steel)' },
			{ id: 'u3', label: 'spiky, event-driven, mostly idle work', group: 'use', color: 'var(--steel)' },
		],
		edges: [
			{ from: 'vm', to: 'o1' },
			{ from: 'ct', to: 'o2' },
			{ from: 'fn', to: 'o3' },
			{ from: 'vm', to: 'u1' },
			{ from: 'ct', to: 'u2' },
			{ from: 'fn', to: 'u3' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={400}
	caption="Read the middle column as the work you keep. The virtual machine keeps the most and hands over the least; the function keeps a handler and hands over everything else. That is why the shapes are a trade and not a ranking: more control is more work, and the right point on the line is set by what the workload actually needs."
/>
