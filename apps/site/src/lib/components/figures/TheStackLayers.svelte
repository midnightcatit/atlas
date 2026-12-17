<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The floor a runtime runs on: a cluster scheduler places the job, a monitoring
	 * system records its health over time, and a storage layer holds the bytes, the
	 * coherent state, and the queryable data the runtime touches.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'cluster', label: 'the cluster it runs in' },
			{ id: 'watch', label: 'the watch over it' },
			{ id: 'data', label: 'the data floor' },
		],
		nodes: [
			{ id: 'job', label: 'the runtime as a job', group: 'cluster', color: 'var(--chart-2)' },
			{
				id: 'borg',
				label: 'Borg: place the job, enforce quota, restart on failure',
				group: 'cluster',
				color: 'var(--chart-3)',
			},
			{
				id: 'monitor',
				label: 'Borgmon and Monarch: metrics over time',
				group: 'watch',
				color: 'var(--chart-5)',
			},
			{ id: 'colossus', label: 'Colossus: durable bytes across machines', group: 'data', color: 'var(--chart-6)' },
			{ id: 'spanner', label: 'Spanner: globally consistent state', group: 'data', color: 'var(--chart-6)' },
			{ id: 'dremel', label: 'Dremel: interactive queries over huge data', group: 'data', color: 'var(--chart-6)' },
		],
		edges: [
			{ from: 'job', to: 'borg' },
			{ from: 'job', to: 'monitor' },
			{ from: 'job', to: 'colossus' },
			{ from: 'job', to: 'spanner' },
			{ from: 'job', to: 'dremel' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={500}
	caption="The floor under the runtime, all publicly documented. Borg places the job on a machine, enforces a quota between teams, and restarts it on failure. Borgmon, and later Monarch, record metrics over time so the service can be watched and alerted on. The data floor holds the bytes (Colossus), the state that must stay globally consistent (Spanner), and the engine that answers interactive queries over huge datasets (Dremel). Each answers a different question about the same service."
/>
