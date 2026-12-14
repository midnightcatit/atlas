<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The programmer's model, as a flow diagram: what the ISA promises a program can
	 * see, with the ALU between the registers and memory.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'fetch', label: 'Fetch' },
			{ id: 'core', label: 'Core' },
			{ id: 'memory', label: 'Memory' },
		],
		nodes: [
			{ id: 'pc', label: 'PC', group: 'fetch', color: 'var(--chart-2)' },
			{ id: 'imem', label: 'instruction memory', group: 'fetch', color: 'var(--chart-7)' },
			{ id: 'regs', label: 'registers r0..r7', group: 'core', color: 'var(--chart-4)' },
			{ id: 'alu', label: 'ALU', group: 'core', color: 'var(--signal)' },
			{ id: 'flags', label: 'flags Z N C V', group: 'core', color: 'var(--copper)' },
			{ id: 'dmem', label: 'data memory', group: 'memory', color: 'var(--chart-7)' },
		],
		edges: [
			{ from: 'pc', to: 'imem', label: 'fetch' },
			{ from: 'regs', to: 'alu', label: 'operands' },
			{ from: 'alu', to: 'regs', label: 'result' },
			{ from: 'alu', to: 'dmem', label: 'load / store' },
			{ from: 'alu', to: 'flags' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="Registers hold the working values, the program counter points at the next instruction, flags record the last comparison, and memory is the rest."
/>
