<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A two-socket machine. Each socket has its own cores, memory controller, and
	 * DRAM, so a core reads its own DRAM directly and the other socket's DRAM only
	 * across the inter-socket link, which is the extra cost NUMA is about.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 's0', label: 'Socket 0' },
			{ id: 'link', label: 'Interconnect' },
			{ id: 's1', label: 'Socket 1' },
		],
		nodes: [
			{ id: 'cores0', label: 'cores', group: 's0', color: 'var(--chart-4)' },
			{ id: 'mc0', label: 'memory controller', group: 's0', color: 'var(--chart-2)' },
			{ id: 'dram0', label: 'DRAM (local)', group: 's0', color: 'var(--copper)' },
			{ id: 'link', label: 'UPI / Infinity Fabric', group: 'link', color: 'var(--steel)' },
			{ id: 'cores1', label: 'cores', group: 's1', color: 'var(--chart-4)' },
			{ id: 'mc1', label: 'memory controller', group: 's1', color: 'var(--chart-2)' },
			{ id: 'dram1', label: 'DRAM (remote)', group: 's1', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'cores0', to: 'mc0', label: 'local, fast' },
			{ from: 'mc0', to: 'dram0' },
			{ from: 'mc0', to: 'link', label: 'cross' },
			{ from: 'link', to: 'mc1' },
			{ from: 'mc1', to: 'dram1' },
			{ from: 'cores1', to: 'mc1', label: 'local, fast' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={300}
	caption="A core on socket 0 reads socket 0's DRAM through its own controller. To read socket 1's DRAM it goes across the link, through the other controller, and the reply comes back the same way. That round trip is the remote-memory tax."
/>
