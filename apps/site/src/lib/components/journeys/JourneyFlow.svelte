<script lang="ts">
	import {
		SvelteFlow,
		Controls,
		MiniMap,
		Background,
		BackgroundVariant,
		MarkerType,
		type Node,
		type Edge,
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import type { Journey } from '@m2m/curriculum';
	import JourneyNode from './JourneyNode.svelte';

	/**
	 * The journey as a Svelte Flow diagram, the strideguide feel: pannable, zoomable,
	 * with a minimap and controls. Nodes are laid out in columns by boundary, in
	 * request order, so the reading direction is the direction of the request. This
	 * is client-only, because Flow measures nodes to lay them out.
	 */
	let { journey }: { journey: Journey } = $props();

	const COL = 250;
	const ROW = 88;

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

	function buildNodes(j: Journey): Node[] {
		const byGroup = new Map<string, Journey['graph']['nodes']>();
		for (const n of j.graph.nodes) {
			const list = byGroup.get(n.group) ?? [];
			list.push(n);
			byGroup.set(n.group, list);
		}
		const out: Node[] = [];
		j.graph.groups.forEach((grp, i) => {
			(byGroup.get(grp.id) ?? []).forEach((n, nodeIndex) => {
				out.push({
					id: n.id,
					type: 'journey',
					position: { x: i * COL, y: nodeIndex * ROW },
					data: { label: n.label, color: KIND_VAR[n.kind] ?? 'var(--steel)' },
				});
			});
		});
		return out;
	}

	const graph = $derived.by(() => ({
		nodes: buildNodes(journey),
		edges: journey.graph.edges.map(
			(e, i): Edge => ({
				id: `e${i}`,
				source: e.from,
				target: e.to,
				label: e.label,
				type: 'smoothstep',
				markerEnd: MarkerType.ArrowClosed,
			}),
		),
	}));

	const nodeTypes = { journey: JourneyNode };
</script>

<div class="flow">
	<SvelteFlow
		nodes={graph.nodes}
		edges={graph.edges}
		{nodeTypes}
		fitView
		panOnScroll
		zoomOnScroll
		zoomOnPinch
		nodesDraggable={false}
		nodesConnectable={false}
		elementsSelectable={false}
		minZoom={0.3}
		maxZoom={1.6}
	>
		<Controls />
		<MiniMap pannable zoomable />
		<Background variant={BackgroundVariant.Dots} />
	</SvelteFlow>
</div>

<style>
	.flow {
		height: 26rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		overflow: hidden;
		background: var(--die);
	}
</style>
