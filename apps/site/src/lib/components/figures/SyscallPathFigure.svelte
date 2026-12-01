<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The syscall path, as a flow diagram: the program calls a library wrapper,
	 * the wrapper sets the registers and executes a trap, and the kernel decides on
	 * the request before returning. The two boxes that matter for cost are the
	 * trap itself and any point where the request has to block.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'user', label: 'user mode' },
			{ id: 'trap', label: 'boundary' },
			{ id: 'kernel', label: 'kernel mode' },
		],
		nodes: [
			{ id: 'app', label: 'application', group: 'user', color: 'var(--chart-3)' },
			{ id: 'libc', label: 'libc wrapper (read, open, ...)', group: 'user', color: 'var(--chart-2)' },
			{ id: 'vds', label: 'vDSO shortcut (clock)', group: 'user', color: 'var(--chart-4)' },
			{ id: 'trap', label: 'SYSCALL / ECALL', group: 'trap', color: 'var(--copper)' },
			{ id: 'entry', label: 'kernel entry, save registers', group: 'kernel', color: 'var(--chart-8)' },
			{ id: 'table', label: 'syscall table, validate args', group: 'kernel', color: 'var(--chart-8)' },
			{ id: 'work', label: 'do the work (may block)', group: 'kernel', color: 'var(--chart-5)' },
			{ id: 'ret', label: 'return to user mode', group: 'kernel', color: 'var(--chart-1)' },
		],
		edges: [
			{ from: 'app', to: 'libc' },
			{ from: 'app', to: 'vds', label: 'no trap' },
			{ from: 'libc', to: 'trap' },
			{ from: 'trap', to: 'entry', label: 'hardware switches mode' },
			{ from: 'entry', to: 'table' },
			{ from: 'table', to: 'work' },
			{ from: 'work', to: 'ret' },
			{ from: 'ret', to: 'app', label: 'same thread' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={430}
	caption="A syscall returns to the thread that made it, so it is a privilege switch, not a context switch. The cost is the trap plus the entry and exit code; the expensive case is the requests that block."
/>
