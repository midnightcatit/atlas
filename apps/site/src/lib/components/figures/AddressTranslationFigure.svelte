<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Address translation, as a flow diagram: the virtual page number looks up a
	 * frame, and the offset passes straight through.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'va', label: 'Virtual address' },
			{ id: 'pt', label: 'Page table' },
			{ id: 'pa', label: 'Physical address' },
		],
		nodes: [
			{ id: 'vpn', label: 'VPN (high bits)', group: 'va', color: 'var(--chart-2)' },
			{ id: 'off', label: 'offset (low bits)', group: 'va', color: 'var(--steel)' },
			{ id: 'pt', label: 'page table', group: 'pt', color: 'var(--chart-5)' },
			{ id: 'frame', label: 'frame', group: 'pa', color: 'var(--signal)' },
			{ id: 'pa', label: 'physical address', group: 'pa', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'vpn', to: 'pt', label: 'lookup' },
			{ from: 'pt', to: 'frame', label: 'map' },
			{ from: 'frame', to: 'pa', label: 'rebuild' },
			{ from: 'off', to: 'pa', label: 'passes through' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={420}
	caption="Translation maps the page number to a frame and leaves the offset alone. It is a lookup on the high bits, and the low bits pass straight through."
/>
