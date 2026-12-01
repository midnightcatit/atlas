<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Raft leader election, as a state diagram. A follower that stops hearing from a
	 * leader starts an election and becomes a candidate. A candidate that wins a
	 * majority becomes leader; a candidate that loses, or sees a higher term, steps
	 * back down. The leader sends heartbeats to hold the role.
	 */
	const graph: FlowGraph = {
		groups: [{ id: 'states', label: 'Node state' }],
		nodes: [
			{ id: 'follower', label: 'follower', group: 'states', color: 'var(--chart-2)' },
			{ id: 'candidate', label: 'candidate', group: 'states', color: 'var(--clock)' },
			{ id: 'leader', label: 'leader', group: 'states', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'follower', to: 'candidate', label: 'election timeout, term + 1' },
			{ from: 'candidate', to: 'leader', label: 'votes from a majority' },
			{ from: 'candidate', to: 'follower', label: 'another wins, or higher term' },
			{ from: 'leader', to: 'follower', label: 'heartbeat stops' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={320}
	caption="Each election bumps a monotonic number called the term, and a node votes at most once per term, so two leaders cannot be elected in the same term. The election timeout is randomized so that nodes do not all become candidates at once, which would split the vote and stall progress. A leader rules only while a majority hears its heartbeats."
/>
