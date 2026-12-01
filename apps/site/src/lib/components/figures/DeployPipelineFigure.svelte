<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A delivery pipeline, as a flow diagram. A merge is built once into an immutable
	 * artifact, and that same artifact is promoted through staging, a canary, and the
	 * full rollout, watched the whole way. A regression rolls back by deploying the
	 * previous artifact, which already exists and was already tested.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'source', label: 'Source' },
			{ id: 'build', label: 'Build' },
			{ id: 'release', label: 'Release' },
			{ id: 'observe', label: 'Observe' },
		],
		nodes: [
			{ id: 'commit', label: 'merge to main', group: 'source', color: 'var(--chart-3)' },
			{ id: 'ci', label: 'CI: typecheck, test, build', group: 'build', color: 'var(--chart-2)' },
			{ id: 'artifact', label: 'immutable artifact (image)', group: 'build', color: 'var(--signal)' },
			{ id: 'staging', label: 'staging', group: 'release', color: 'var(--chart-6)' },
			{ id: 'canary', label: 'canary, a slice of traffic', group: 'release', color: 'var(--clock)' },
			{ id: 'full', label: 'full rollout', group: 'release', color: 'var(--chart-1)' },
			{ id: 'monitor', label: 'watch the golden signals', group: 'observe', color: 'var(--chart-5)' },
			{ id: 'rollback', label: 'rollback to previous artifact', group: 'observe', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'commit', to: 'ci' },
			{ from: 'ci', to: 'artifact', label: 'build once' },
			{ from: 'artifact', to: 'staging' },
			{ from: 'staging', to: 'canary', label: 'gates pass' },
			{ from: 'canary', to: 'full', label: 'looks healthy' },
			{ from: 'full', to: 'monitor' },
			{ from: 'monitor', to: 'rollback', label: 'regression' },
			{ from: 'rollback', to: 'staging', label: 'redeploy the old one' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={400}
	caption="Building once and promoting the same artifact is what makes a rollback trustworthy: the previous version is not a guess, it is the exact bytes that ran before. Each stage is a gate, and the canary is the gate that limits the blast radius of a bad release to a slice of real traffic. Watching after the rollout is not optional; the deploy is not finished until the signals are steady."
/>
