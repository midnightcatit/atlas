<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A three-state regime chain. The next state depends only on the current one,
	 * and each state carries its own return distribution. The arrows are the
	 * transition probabilities, drawn as illustrative numbers.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'states', label: 'Regimes' },
			{ id: 'next', label: 'Next period' },
		],
		nodes: [
			{ id: 'quiet', label: 'quiet', group: 'states', color: 'var(--chart-4)' },
			{ id: 'trend', label: 'trending', group: 'states', color: 'var(--chart-2)' },
			{ id: 'stress', label: 'stressed', group: 'states', color: 'var(--chart-5)' },
			{ id: 'stay', label: 'usually stays', group: 'next', color: 'var(--steel)' },
			{ id: 'flip', label: 'occasionally flips', group: 'next', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'quiet', to: 'stay', label: 'p = 0.95' },
			{ from: 'trend', to: 'stay', label: 'p = 0.90' },
			{ from: 'stress', to: 'stay', label: 'p = 0.85' },
			{ from: 'quiet', to: 'flip', label: 'p = 0.05' },
			{ from: 'trend', to: 'flip', label: 'p = 0.10' },
			{ from: 'stress', to: 'flip', label: 'p = 0.15' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={300}
	caption="The chain has no long memory: only the current state matters. The probabilities are illustrative, but the shape is the point. Stressed states are the least sticky and the most dangerous, and they cluster, which is why volatility comes in bursts."
/>
