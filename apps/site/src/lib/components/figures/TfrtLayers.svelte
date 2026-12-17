<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The layer below the compiled graph. A graph optimizer rewrites the graph
	 * before it runs, fusing operators; the graph executor (TFRT) then schedules the
	 * operations and dispatches each to its kernel on the device. A session wraps
	 * the graph and its state for one run.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'above', label: 'made cheaper before the run' },
			{ id: 'runtime', label: 'the runtime underneath' },
			{ id: 'below', label: 'the device' },
		],
		nodes: [
			{
				id: 'graph',
				label: 'framework graph: ops and data',
				group: 'above',
				color: 'var(--chart-2)',
			},
			{
				id: 'grappler',
				label: 'graph optimizer: fuse conv, bias, activation',
				group: 'above',
				color: 'var(--chart-3)',
			},
			{
				id: 'session',
				label: 'session: owns the graph, variables, and run',
				group: 'runtime',
				color: 'var(--chart-8)',
			},
			{
				id: 'executor',
				label: 'graph executor (TFRT): schedule and dispatch',
				group: 'runtime',
				color: 'var(--chart-1)',
			},
			{
				id: 'ready',
				label: 'ready queue: an op starts when its inputs exist',
				group: 'runtime',
				color: 'var(--chart-5)',
			},
			{ id: 'kernel', label: 'kernel: one fused op, one pass', group: 'below', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'graph', to: 'grappler' },
			{ from: 'grappler', to: 'executor' },
			{ from: 'session', to: 'executor' },
			{ from: 'executor', to: 'ready' },
			{ from: 'ready', to: 'kernel' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={520}
	caption="Two layers sit under the framework. Above the run, a graph optimizer rewrites the graph to make it cheaper, and the rewrite that pays most is fusion, combining a convolution, a bias add, and an activation into one kernel so the intermediate tensor never goes to memory. Below the run, the graph executor schedules the operations and dispatches each to its kernel on the device. A session owns the graph, its variables, and the lifecycle of the run, which is why a switch between runtimes is a session-level choice and stays contained."
/>
