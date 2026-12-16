<script lang="ts">
	/**
	 * The design map canvas. It draws one design's `graph`: role-shaped nodes, the
	 * interface written on each edge, an annotation node for free text beside a
	 * store, and a drill chip on a node that names a component. It shares the
	 * layout engine with the concept map (measure, then ELK in a worker) but keeps
	 * its own node vocabulary, so the concept map is untouched.
	 *
	 * The map is presentational: give it a graph and it draws it. It knows nothing
	 * about the page around it.
	 */
	import { setContext } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import {
		SvelteFlow,
		Controls,
		Background,
		BackgroundVariant,
		Panel,
		MarkerType,
		Position,
		type Node,
		type Edge,
		type NodeTypes,
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import type { DesignGraph } from '@m2m/curriculum';
	import { GRAPH_FOCUS, type GraphFocus } from './focus';
	import { graphTheme } from './graphTheme.svelte';
	import { graphVars, xyflowVars } from './palette';
	import {
		createLayoutRunner,
		provisionalPositions,
		type LayoutInput,
		type LayoutNode,
		type LayoutPositions,
	} from './layout';
	import SystemMapNode from './SystemMapNode.svelte';
	import GraphLayoutBridge from './GraphLayoutBridge.svelte';

	type MapNodeData = { node: DesignGraph['nodes'][number] };

	let { graph, direction = 'LR' }: { graph: DesignGraph; direction?: 'LR' | 'TB' } = $props();

	const theme = graphTheme();
	const reduced = $derived(prefersReducedMotion.current);

	const runner = createLayoutRunner();
	$effect(() => () => runner.dispose());

	const nodeTypes: NodeTypes = { role: SystemMapNode };

	let positions = $state.raw<LayoutPositions>({});
	let engine = $state<'elk' | 'fallback' | null>(null);
	let hoveredId = $state<string | null>(null);
	let localFocusId = $state<string | null>(null);

	let root = $state<HTMLElement | null>(null);
	let aspect = $state(1.7);
	let canvasW = $state(900);

	$effect(() => {
		const el = root;
		if (!el) return;
		const update = () => {
			aspect = el.clientWidth / Math.max(1, el.clientHeight);
			canvasW = el.clientWidth;
		};
		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	});

	const NODE_W = 200;
	const maxZoom = $derived(Math.max(1.4, (0.8 * canvasW) / NODE_W));

	const laidOut = $derived(graph.nodes.length === 0 || Object.keys(positions).length > 0);

	const activeId = $derived(hoveredId ?? localFocusId);
	const neighborSet = $derived(neighborsOf(graph, activeId));

	const focus: GraphFocus = {
		get activeId() {
			return activeId;
		},
		get focusedId() {
			return null;
		},
		isNeighbor: (id) => neighborSet.has(id),
		isEdgeActive: (from, to) => activeId !== null && (from === activeId || to === activeId),
		isEdgeDimmed: () => false,
		setLocalFocus: (id) => {
			localFocusId = id;
		},
		clearLocalFocus: (id) => {
			if (localFocusId === id) localFocusId = null;
		},
	};
	setContext(GRAPH_FOCUS, focus);

	const edgeColor = $derived.by(() => {
		const map: Record<string, string> = {
			request: 'var(--chart-2)',
			response: 'var(--chart-4)',
			async: 'var(--chart-3)',
			write: 'var(--chart-5)',
			read: 'var(--chart-1)',
		};
		return map;
	});

	// Read order for the tab list and the screen-reader list: left to right on a
	// horizontal map, top to bottom on a vertical one.
	const orderedNodes = $derived.by(() => {
		const pos = positions;
		return [...graph.nodes]
			.map((node, index) => ({ node, index }))
			.sort((a, b) => {
				const pa = pos[a.node.id] ?? { x: 0, y: 0 };
				const pb = pos[b.node.id] ?? { x: 0, y: 0 };
				const lead = direction === 'LR' ? pa.x - pb.x : pa.y - pb.y;
				if (lead !== 0) return lead;
				const cross = direction === 'LR' ? pa.y - pb.y : pa.x - pb.x;
				if (cross !== 0) return cross;
				return a.index - b.index;
			})
			.map((entry) => entry.node);
	});

	const nodes = $derived<Node<MapNodeData>[]>(
		graph.nodes.map((node) => ({
			id: node.id,
			type: 'role',
			position: positions[node.id] ?? provisionalPositions(graph.nodes.map((n) => n.id))[node.id]!,
			data: { node },
			sourcePosition: direction === 'LR' ? Position.Right : Position.Bottom,
			targetPosition: direction === 'LR' ? Position.Left : Position.Top,
			draggable: false,
			focusable: false,
			ariaRole: 'presentation',
		})),
	);

	const edges = $derived<Edge[]>(
		graph.edges.map((edge, i) => {
			const color = edgeColor[edge.kind] ?? 'var(--g-edge)';
			const active = focus.isEdgeActive(edge.from, edge.to);
			return {
				id: `${edge.from}->${edge.to}:${i}`,
				source: edge.from,
				target: edge.to,
				type: 'smoothstep',
				animated: !reduced && edge.kind === 'async',
				markerEnd: { type: MarkerType.ArrowClosed, color },
				label: edge.label,
				labelStyle: 'font-family: var(--font-data); font-size: 10px;',
				style: active ? `stroke:${color}; stroke-width:2.25` : `stroke:${color}`,
			};
		}),
	);

	const layoutKey = $derived(`${direction}:${graph.nodes.length}:${graph.edges.length}`);

	async function handleMeasured(_graph: DesignGraph, measured: LayoutNode[]) {
		const input: LayoutInput = {
			direction,
			edgeRouting: 'POLYLINE',
			nodes: measured,
			edges: graph.edges.map((edge) => ({ from: edge.from, to: edge.to })),
			aspect,
			wrap: true,
		};
		const result = await runner.layout(input);
		positions = result.positions;
		engine = result.engine;
	}

	function neighborsOf(target: DesignGraph, id: string | null): Set<string> {
		const set = new Set<string>();
		if (!id) return set;
		for (const edge of target.edges) {
			if (edge.from === id) set.add(edge.to);
			else if (edge.to === id) set.add(edge.from);
		}
		return set;
	}

	const legend = [
		{ key: 'client', label: 'client' },
		{ key: 'service', label: 'service' },
		{ key: 'store', label: 'store' },
		{ key: 'cache', label: 'cache' },
		{ key: 'queue', label: 'queue' },
		{ key: 'external', label: 'external' },
	];
</script>

<div
	bind:this={root}
	class="sm-graph"
	style="{graphVars(theme.current)};{xyflowVars(theme.current)}"
	data-engine={engine ?? 'pending'}
	role="group"
	aria-label="System design map. Click to interact: scroll to zoom, drag to pan."
>
	<ul class="sr-only">
		{#each orderedNodes as node (node.id)}
			<li>
				{node.label}{#if node.note}
					({node.note}){/if}
			</li>
		{/each}
	</ul>
	<div class="sm-stage" class:is-ready={laidOut}>
		<SvelteFlow
			{nodes}
			{edges}
			{nodeTypes}
			forceColorMode={theme.current}
			onnodepointerenter={({ node }) => (hoveredId = node.id)}
			onnodepointerleave={({ node }) => (hoveredId = hoveredId === node.id ? null : hoveredId)}
			nodesDraggable={false}
			nodesConnectable={false}
			elementsSelectable={false}
			nodesFocusable={false}
			edgesFocusable={false}
			panOnScroll={true}
			zoomOnDoubleClick={false}
			minZoom={0.2}
			{maxZoom}
			fitView={false}
			defaultMarkerColor={null}
		>
			<Background variant={BackgroundVariant.Dots} gap={22} size={1.4} />
			<Controls position="bottom-left" />
			<GraphLayoutBridge
				view={graph}
				{laidOut}
				{reduced}
				focusedId={null}
				fitIds={[]}
				{layoutKey}
				container={root}
				onMeasured={handleMeasured}
			/>
			<Panel position="top-right">
				<div class="sm-legend">
					{#each legend as l (l.key)}
						<span class="sm-key" data-role={l.key}>{l.label}</span>
					{/each}
				</div>
			</Panel>
		</SvelteFlow>
	</div>
	{#if graph.nodes.length === 0}
		<p class="sm-status">This map has no nodes yet.</p>
	{:else if !laidOut}
		<p class="sm-status" role="status">Laying out the map</p>
	{/if}
</div>

<style>
	.sm-graph {
		position: relative;
		width: 100%;
		height: clamp(24rem, 62svh, 46rem);
		border: 1px solid var(--g-hairline);
		border-radius: var(--radius-lg);
		background: var(--g-surface);
		color: var(--g-ink);
		overflow: hidden;
		touch-action: none;
	}
	.sm-stage {
		position: absolute;
		inset: 0;
	}
	.sm-stage:not(.is-ready) {
		visibility: hidden;
	}
	.sm-status {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		margin: 0;
		color: var(--g-note);
		font-size: 0.8125rem;
	}
	.sm-legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		justify-content: flex-end;
		max-width: 18rem;
	}
	.sm-key {
		--role-client: var(--chart-8);
		--role-service: var(--chart-1);
		--role-store: var(--chart-3);
		--role-cache: var(--chart-2);
		--role-queue: var(--chart-6);
		--role-external: var(--steel);
		padding: 2px 8px;
		border: 1px solid var(--g-hairline);
		border-radius: 999px;
		background: var(--g-surface);
		color: color-mix(in oklab, var(--g-ink) 70%, var(--g-note));
		font-family: var(--font-data);
		font-size: 10px;
		letter-spacing: 0.04em;
	}
	.sm-key::before {
		content: '';
		display: inline-block;
		width: 7px;
		height: 7px;
		margin-right: 5px;
		border-radius: 999px;
		background: var(--role-service);
		vertical-align: middle;
	}
	.sm-key[data-role='client']::before {
		background: var(--role-client);
	}
	.sm-key[data-role='service']::before {
		background: var(--role-service);
	}
	.sm-key[data-role='store']::before {
		background: var(--role-store);
	}
	.sm-key[data-role='cache']::before {
		background: var(--role-cache);
	}
	.sm-key[data-role='queue']::before {
		background: var(--role-queue);
	}
	.sm-key[data-role='external']::before {
		background: var(--role-external);
	}
</style>
