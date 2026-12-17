<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Execution of a compiled program. The compiler produced an executable bound
	 * to one device and one set of shapes; execution queues it, the runtime starts
	 * each operation as its inputs become ready, and the host only waits at the
	 * barrier where it needs a result back on the CPU.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'build', label: 'compiled ahead of the run' },
			{ id: 'run', label: 'execution, on the device' },
		],
		nodes: [
			{
				id: 'exe',
				label: 'executable: planned for these shapes',
				group: 'build',
				color: 'var(--chart-1)',
			},
			{
				id: 'queue',
				label: 'execute (async): queue the work, return',
				group: 'run',
				color: 'var(--chart-3)',
			},
			{
				id: 'deps',
				label: 'ready queue: start what has its inputs',
				group: 'run',
				color: 'var(--chart-5)',
			},
			{
				id: 'dev',
				label: 'device: runs the work on its own clock',
				group: 'run',
				color: 'var(--copper)',
			},
			{
				id: 'barrier',
				label: 'barrier: copy back, block until it is done',
				group: 'run',
				color: 'var(--chart-8)',
			},
			{
				id: 'newshape',
				label: 'a new shape: compile again',
				group: 'run',
				color: 'var(--chart-6)',
			},
		],
		edges: [
			{ from: 'exe', to: 'queue' },
			{ from: 'queue', to: 'deps' },
			{ from: 'deps', to: 'dev' },
			{ from: 'dev', to: 'barrier', label: 'only when a result is needed' },
			{ from: 'dev', to: 'newshape', label: 'shape changed' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={520}
	caption="Execution runs the compiled plan. The call that starts it returns before the work finishes, so the host queues the next thing while the device computes, and the runtime starts each operation once its inputs exist. The host waits only at the barrier, when it needs a result copied back. If a later call uses a shape the plan was not built for, the executable is compiled again, which is the stall on the first run at a new shape."
/>
