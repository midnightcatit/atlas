<script lang="ts">
	import { allModules, moduleHref, type Journey } from '@m2m/curriculum';
	import { goto } from '$app/navigation';
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The journey as a Svelte Flow diagram: services as nodes, calls as labelled
	 * edges, and each tier as a boundary, so you can see what is inside the system
	 * and what is not. Built on the shared flow engine.
	 */
	let { journey }: { journey: Journey } = $props();

	const KIND_VAR: Record<string, string> = {
		net: 'var(--chart-2)',
		edge: 'var(--chart-1)',
		compute: 'var(--chart-3)',
		cache: 'var(--chart-4)',
		db: 'var(--chart-5)',
		queue: 'var(--chart-6)',
		store: 'var(--chart-7)',
		render: 'var(--chart-8)',
		gpu: 'var(--copper)',
	};

	const graph = $derived<FlowGraph>({
		groups: journey.graph.groups,
		nodes: journey.graph.nodes.map((n) => {
			const mod = n.module ? allModules.find((m) => m.id === n.module) : undefined;
			return {
				id: n.id,
				label: n.label,
				group: n.group,
				color: KIND_VAR[n.kind] ?? 'var(--steel)',
				href: mod ? moduleHref(mod) : undefined,
			};
		}),
		edges: journey.graph.edges,
	});
</script>

<FlowDiagram
	{graph}
	height={440}
	caption="Boxes are services, arrows are calls, and the groups are boundaries: what is yours, what is the edge, and what is rented. Drag to pan and scroll to zoom."
	onNode={(node) => {
		if (node.href) goto(node.href);
	}}
/>
