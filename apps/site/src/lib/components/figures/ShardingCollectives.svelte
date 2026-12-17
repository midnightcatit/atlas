<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Sharding and a collective. One tensor is split into shards, one per device.
	 * Each device computes its partial result, and an all-reduce combines those
	 * partials into one total that every device ends up holding. The split makes
	 * the work parallel; the collective makes it correct again.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'split', label: 'one program, one tensor, split' },
			{ id: 'compute', label: 'each device computes its slice' },
			{ id: 'combine', label: 'the collective puts it back together' },
		],
		nodes: [
			{ id: 'tensor', label: 'one tensor, one sharding spec', group: 'split', color: 'var(--chart-2)' },
			{ id: 's0', label: 'shard 0 on device 0', group: 'split', color: 'var(--chart-3)' },
			{ id: 's1', label: 'shard 1 on device 1', group: 'split', color: 'var(--chart-3)' },
			{ id: 's2', label: 'shard 2 on device 2', group: 'split', color: 'var(--chart-3)' },
			{ id: 'p0', label: 'partial 0', group: 'compute', color: 'var(--chart-5)' },
			{ id: 'p1', label: 'partial 1', group: 'compute', color: 'var(--chart-5)' },
			{ id: 'p2', label: 'partial 2', group: 'compute', color: 'var(--chart-5)' },
			{ id: 'allreduce', label: 'all-reduce: sum, then broadcast', group: 'combine', color: 'var(--chart-1)' },
			{ id: 'result', label: 'one total, on every device', group: 'combine', color: 'var(--chart-1)' },
		],
		edges: [
			{ from: 'tensor', to: 's0' },
			{ from: 'tensor', to: 's1' },
			{ from: 'tensor', to: 's2' },
			{ from: 's0', to: 'p0' },
			{ from: 's1', to: 'p1' },
			{ from: 's2', to: 'p2' },
			{ from: 'p0', to: 'allreduce' },
			{ from: 'p1', to: 'allreduce' },
			{ from: 'p2', to: 'allreduce' },
			{ from: 'allreduce', to: 'result' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={520}
	caption="Sharding splits one computation across devices, each holding a slice, and a collective joins the slices again. All-reduce sums each device's partial value into one total and hands that same total to every device, so the group ends up agreeing. It is a meeting every device has to reach, so the group moves at the pace of the slowest member and the slowest link between them."
/>
