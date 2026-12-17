<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The life of a buffer: it arrives on the host, crosses to the device once, is
	 * handed to an operation (donation) so the result can be written in place, and
	 * can be lent to another library (an external reference) while a reference
	 * count keeps its memory alive. Every rule here exists to avoid a copy.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'host', label: 'host memory' },
			{ id: 'device', label: 'device memory' },
			{ id: 'shared', label: 'across a boundary' },
		],
		nodes: [
			{ id: 'hostbuf', label: 'input buffer on the host', group: 'host', color: 'var(--chart-2)' },
			{
				id: 'xfer',
				label: 'transfer to device (a stall)',
				group: 'device',
				color: 'var(--chart-5)',
			},
			{
				id: 'devbuf',
				label: 'device buffer, donated to the op',
				group: 'device',
				color: 'var(--chart-3)',
			},
			{
				id: 'exec',
				label: 'execute: write the result in place',
				group: 'device',
				color: 'var(--chart-1)',
			},
			{
				id: 'out',
				label: 'result buffer, still on the device',
				group: 'device',
				color: 'var(--chart-1)',
			},
			{
				id: 'ext',
				label: 'lent out, held by a reference count',
				group: 'shared',
				color: 'var(--chart-8)',
			},
		],
		edges: [
			{ from: 'hostbuf', to: 'xfer' },
			{ from: 'xfer', to: 'devbuf' },
			{ from: 'devbuf', to: 'exec', label: 'donation: no input copy' },
			{ from: 'exec', to: 'out' },
			{ from: 'out', to: 'ext', label: 'external reference' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={520}
	caption="A buffer is a handle to memory, and everything here is about not moving that memory. The transfer across the link is the one unavoidable stall. Donation lets an operation write its result into storage it was given, saving a second allocation. An external reference lends device memory to another library, and a reference count releases it only when the last holder drops it."
/>
