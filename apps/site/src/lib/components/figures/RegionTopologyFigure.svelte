<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A region and its zones, plus the two faces of the service: the control plane
	 * that creates things and the data plane that serves traffic. The point is that
	 * the zone is the failure domain and the plane is the thing that fails
	 * separately, so the two axes are worth holding apart.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'control', label: 'Control plane' },
			{ id: 'region', label: 'Region' },
		],
		nodes: [
			{ id: 'api', label: 'management API and console', group: 'control', color: 'var(--chart-3)' },
			{ id: 'scheduler', label: 'scheduler places the resource', group: 'control', color: 'var(--chart-3)' },
			{ id: 'a', label: 'zone A', group: 'region', color: 'var(--chart-1)' },
			{ id: 'b', label: 'zone B', group: 'region', color: 'var(--chart-1)' },
			{ id: 'c', label: 'zone C', group: 'region', color: 'var(--chart-1)' },
			{ id: 'lb', label: 'load balancer spans the zones', group: 'region', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'api', to: 'scheduler', label: 'you ask' },
			{ from: 'scheduler', to: 'a' },
			{ from: 'scheduler', to: 'b' },
			{ from: 'scheduler', to: 'c' },
			{ from: 'lb', to: 'a' },
			{ from: 'lb', to: 'b' },
			{ from: 'lb', to: 'c' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={360}
	caption="The control plane creates the resource and the data plane serves it, and they fail on their own. Inside a region the zones are separate failure domains, so a service spread across all three keeps answering when one is dark. Typical cross-zone round trips are well under a millisecond; a cross-region one is tens of milliseconds or more, set by distance."
/>
