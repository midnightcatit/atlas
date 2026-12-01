<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The performance loop, as a flow diagram: measure a baseline, profile to find
	 * where the time went, form one hypothesis, change one thing, and measure again.
	 * The change stays only if the number moved, and it is reverted otherwise. The
	 * back edge from verify to measure is the whole method.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'observe', label: 'observe' },
			{ id: 'think', label: 'reason' },
			{ id: 'act', label: 'act' },
		],
		nodes: [
			{ id: 'baseline', label: 'measure a baseline', group: 'observe', color: 'var(--chart-2)' },
			{ id: 'profile', label: 'profile and read counters', group: 'observe', color: 'var(--chart-2)' },
			{ id: 'why', label: 'name the cost (miss, branch, copy)', group: 'think', color: 'var(--chart-3)' },
			{ id: 'hyp', label: 'one hypothesis', group: 'think', color: 'var(--chart-3)' },
			{ id: 'change', label: 'change one thing', group: 'act', color: 'var(--copper)' },
			{ id: 'verify', label: 'measure again', group: 'act', color: 'var(--copper)' },
			{ id: 'keep', label: 'keep if it helped, revert if not', group: 'act', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'baseline', to: 'profile' },
			{ from: 'profile', to: 'why' },
			{ from: 'why', to: 'hyp' },
			{ from: 'hyp', to: 'change' },
			{ from: 'change', to: 'verify' },
			{ from: 'verify', to: 'keep' },
			{ from: 'verify', to: 'profile', label: 'a new question' },
			{ from: 'keep', to: 'baseline', label: 'next bottleneck' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={420}
	caption="Two loops, and both matter. The outer loop is done when the next bottleneck is not worth the effort; the inner loop is one change at a time. Skipping the measurement is how an optimization becomes a diff that made things slower."
/>
