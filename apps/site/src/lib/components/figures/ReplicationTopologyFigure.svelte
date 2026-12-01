<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Leader-based replication, as a flow diagram: the client writes to the leader,
	 * the leader appends to its log and ships the entry to the followers, and the
	 * write is acknowledged once a majority has it. A lagging follower can still
	 * serve reads, which is where stale data comes from.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'client', label: 'Client' },
			{ id: 'leader', label: 'Leader' },
			{ id: 'followers', label: 'Followers' },
		],
		nodes: [
			{ id: 'write', label: 'write x = 1', group: 'client', color: 'var(--chart-3)' },
			{ id: 'lead', label: 'leader: append to log', group: 'leader', color: 'var(--signal)' },
			{ id: 'f1', label: 'follower 1: apply', group: 'followers', color: 'var(--chart-1)' },
			{ id: 'f2', label: 'follower 2: apply', group: 'followers', color: 'var(--chart-2)' },
			{ id: 'f3', label: 'follower 3: lagging', group: 'followers', color: 'var(--chart-6)' },
			{ id: 'ack', label: 'majority reached, commit', group: 'followers', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'write', to: 'lead' },
			{ from: 'lead', to: 'f1', label: 'replicate' },
			{ from: 'lead', to: 'f2', label: 'replicate' },
			{ from: 'lead', to: 'f3', label: 'replicate' },
			{ from: 'f1', to: 'ack' },
			{ from: 'f2', to: 'ack' },
			{ from: 'ack', to: 'write', label: 'acknowledged' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={360}
	caption="One leader takes every write, which keeps the order of operations total and simple. The write is committed once a majority of nodes has it, so the cluster survives the loss of a minority. A read served by a lagging follower, like follower 3 here, can miss a write that already committed, which is what replication lag means in practice."
/>
