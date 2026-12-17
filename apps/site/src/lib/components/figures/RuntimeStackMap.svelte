<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The runtime track as one stack: a program is lowered by the compiler, handed
	 * across one interface to a plugin for one device, and the buffers it touches
	 * cross that same boundary. The runtime underneath runs the compiled work and
	 * reports the signals that say how it is doing. Each box is one module.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'program', label: 'the program' },
			{ id: 'compile', label: 'the compiler' },
			{ id: 'boundary', label: 'the boundary' },
			{ id: 'device', label: 'the device' },
			{ id: 'around', label: 'underneath and around' },
		],
		nodes: [
			{ id: 'programNode', label: 'a program: a graph of tensor ops', group: 'program', color: 'var(--chart-2)' },
			{ id: 'xla', label: 'XLA: compiles the graph, fuses, plans memory', group: 'compile', color: 'var(--chart-3)' },
			{ id: 'pjrt', label: 'PJRT: one interface, a C struct of function pointers', group: 'boundary', color: 'var(--chart-1)' },
			{ id: 'buffer', label: 'buffers: transfer, donation, external reference', group: 'boundary', color: 'var(--chart-5)' },
			{ id: 'plugin', label: 'a plugin per accelerator', group: 'boundary', color: 'var(--chart-6)' },
			{ id: 'device', label: 'the device: GPU, TPU, or CPU', group: 'device', color: 'var(--copper)' },
			{ id: 'runtime', label: 'the runtime underneath: sessions, dispatch, fusion', group: 'around', color: 'var(--chart-8)' },
			{ id: 'signals', label: 'signals: counters, load, shedding', group: 'around', color: 'var(--chart-8)' },
		],
		edges: [
			{ from: 'programNode', to: 'xla' },
			{ from: 'xla', to: 'pjrt' },
			{ from: 'pjrt', to: 'plugin' },
			{ from: 'pjrt', to: 'buffer' },
			{ from: 'plugin', to: 'device' },
			{ from: 'xla', to: 'runtime' },
			{ from: 'runtime', to: 'signals' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={600}
	caption="Read it top to bottom. A program is lowered by the compiler (XLA) into a compiled executable, which is handed across one interface (PJRT, a C struct of function pointers) to a plugin for one device. The buffers the program touches cross that same boundary, and the rules there (transfer, donation, external reference) exist to keep the data from being copied. The runtime underneath runs the compiled work and reports the signals (counters, load) that say how it is doing. Every box is taught by one module in this track, in this order, and the drill at the end turns them into interview answers."
/>
