<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The compiler pipeline, as a flow diagram: a front end that understands the
	 * source, a middle end that optimizes a machine-independent IR, a back end that
	 * lowers to a target, and the assembler and linker that finish the job.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'front', label: 'front end' },
			{ id: 'middle', label: 'middle end' },
			{ id: 'back', label: 'back end' },
			{ id: 'link', label: 'assemble and link' },
		],
		nodes: [
			{ id: 'lex', label: 'lex to tokens', group: 'front', color: 'var(--chart-2)' },
			{ id: 'parse', label: 'parse to a syntax tree', group: 'front', color: 'var(--chart-2)' },
			{ id: 'types', label: 'typecheck', group: 'front', color: 'var(--chart-2)' },
			{ id: 'ir', label: 'lower to IR', group: 'middle', color: 'var(--chart-3)' },
			{ id: 'opt', label: 'optimize (inline, unroll, fold)', group: 'middle', color: 'var(--copper)' },
			{ id: 'isel', label: 'instruction selection', group: 'back', color: 'var(--chart-1)' },
			{ id: 'regs', label: 'register allocation', group: 'back', color: 'var(--chart-1)' },
			{ id: 'sched', label: 'instruction scheduling', group: 'back', color: 'var(--chart-1)' },
			{ id: 'asm', label: 'assembly', group: 'link', color: 'var(--chart-8)' },
			{ id: 'obj', label: 'object file', group: 'link', color: 'var(--chart-8)' },
			{ id: 'exe', label: 'executable, linked', group: 'link', color: 'var(--chart-5)' },
		],
		edges: [
			{ from: 'lex', to: 'parse' },
			{ from: 'parse', to: 'types' },
			{ from: 'types', to: 'ir' },
			{ from: 'ir', to: 'opt' },
			{ from: 'opt', to: 'isel' },
			{ from: 'isel', to: 'regs' },
			{ from: 'regs', to: 'sched' },
			{ from: 'sched', to: 'asm' },
			{ from: 'asm', to: 'obj' },
			{ from: 'obj', to: 'exe', label: 'link with libraries' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={560}
	caption="The front end knows the language and not the machine; the back end knows the machine and not the language. The middle end in IR is where the optimizations live, which is why one set of passes serves C, C++, and Rust at once."
/>
