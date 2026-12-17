<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The compiler and the runtime as two sides of one boundary. On the left the
	 * program is rewritten before it ever runs; on the right the finished program
	 * is launched, given memory, and scheduled onto a device. The line between the
	 * boxes is the boundary, and it moves with the language and the target.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'build', label: 'build time: decide what runs' },
			{ id: 'run', label: 'run time: decide when, where, with what' },
		],
		nodes: [
			{ id: 'program', label: 'program: a graph of work', group: 'build', color: 'var(--chart-2)' },
			{
				id: 'compiler',
				label: 'compiler: rewrites it for a target',
				group: 'build',
				color: 'var(--chart-3)',
			},
			{ id: 'exe', label: 'executable for one machine', group: 'build', color: 'var(--chart-1)' },
			{
				id: 'runtime',
				label: 'runtime: launches and schedules',
				group: 'run',
				color: 'var(--chart-5)',
			},
			{ id: 'mem', label: 'memory allocator', group: 'run', color: 'var(--chart-8)' },
			{ id: 'sched', label: 'scheduler', group: 'run', color: 'var(--chart-8)' },
			{ id: 'device', label: 'device: runs the work', group: 'run', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'program', to: 'compiler' },
			{ from: 'compiler', to: 'exe' },
			{ from: 'exe', to: 'runtime', label: 'the boundary' },
			{ from: 'runtime', to: 'mem' },
			{ from: 'runtime', to: 'sched' },
			{ from: 'mem', to: 'device' },
			{ from: 'sched', to: 'device' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={520}
	caption="The compiler answers what runs and does its work before the program ever executes. The runtime answers when, where, and with what, and does its work every time. The line between them is not fixed: a just-in-time compiler crosses it during the run, an ahead-of-time build pushes it all to the left."
/>
