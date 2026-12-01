<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Linking and loading, as a flow diagram: object files and libraries go to the
	 * linker, which lays them out and resolves symbols into an executable. At run
	 * time the loader maps the shared libraries and fills in the addresses the linker
	 * left for it, which is the startup cost.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'in', label: 'build inputs' },
			{ id: 'link', label: 'link time' },
			{ id: 'run', label: 'run time' },
		],
		nodes: [
			{ id: 'a', label: 'main.o (defines main)', group: 'in', color: 'var(--chart-2)' },
			{ id: 'b', label: 'util.o (needs malloc)', group: 'in', color: 'var(--chart-2)' },
			{ id: 'lib', label: 'libc.so, libm.so', group: 'in', color: 'var(--chart-2)' },
			{ id: 'res', label: 'resolve symbols, relocate', group: 'link', color: 'var(--copper)' },
			{ id: 'exe', label: 'lay out one address space', group: 'link', color: 'var(--copper)' },
			{ id: 'load', label: 'loader maps shared libs', group: 'run', color: 'var(--chart-1)' },
			{ id: 'got', label: 'PLT and GOT patched', group: 'run', color: 'var(--chart-5)' },
			{ id: 'go', label: 'start at _start, call main', group: 'run', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'a', to: 'res' },
			{ from: 'b', to: 'res' },
			{ from: 'lib', to: 'res' },
			{ from: 'res', to: 'exe' },
			{ from: 'exe', to: 'load', label: 'the kernel starts the process' },
			{ from: 'load', to: 'got' },
			{ from: 'got', to: 'go' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={400}
	caption="Link time fixes what it can and leaves shared-library addresses for run time. Every dynamic call then goes through the PLT and GOT, and the loader's work is a fixed cost a short-lived process pays before its first useful instruction."
/>
