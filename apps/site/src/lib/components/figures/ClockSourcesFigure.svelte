<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The clocks a program can read, grouped by what question they answer. The
	 * wall clock is for stamping events in the world; the monotonic clocks are for
	 * measuring elapsed time and never call back into the kernel on the fast path;
	 * the timestamp counter is the cheapest read of all but belongs to a core.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'world', label: 'Time in the world' },
			{ id: 'elapsed', label: 'Elapsed time' },
			{ id: 'hardware', label: 'Hardware counter' },
		],
		nodes: [
			{ id: 'realtime', label: 'CLOCK_REALTIME', group: 'world', color: 'var(--chart-7)' },
			{ id: 'monotonic', label: 'CLOCK_MONOTONIC', group: 'elapsed', color: 'var(--signal)' },
			{ id: 'raw', label: 'CLOCK_MONOTONIC_RAW', group: 'elapsed', color: 'var(--chart-1)' },
			{ id: 'tsc', label: 'TSC (rdtsc)', group: 'hardware', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'realtime', to: 'realtime', label: 'settable, can jump' },
			{ from: 'monotonic', to: 'raw', label: 'no rate adjustment' },
			{ from: 'raw', to: 'tsc', label: 'read a raw counter' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={360}
	caption="For measuring a duration, stay in the elapsed-time column: CLOCK_MONOTONIC reads through the vDSO and never steps back. The wall clock is only for stamping events in absolute time, and the raw counter is for the tightest loops, where you accept its per-core nature."
/>
