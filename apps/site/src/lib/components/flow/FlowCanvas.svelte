<script lang="ts">
	import { onMount } from 'svelte';
	import {
		SvelteFlow,
		Controls,
		MiniMap,
		Background,
		BackgroundVariant,
		MarkerType,
		Panel,
		type Node,
		type Edge,
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import FlowNode from './FlowNode.svelte';
	import { autoLayout } from './layout';
	import type { FlowGraph } from './types';

	/**
	 * The Svelte Flow canvas. Client-only, because Flow measures nodes to lay them
	 * out. Nodes are placed in columns by group, and an Auto layout button tidies
	 * the graph into even layers. A fullscreen control sits with the layout controls.
	 */
	let { graph, highlight = [] }: { graph: FlowGraph; highlight?: string[] } = $props();

	const COL = 250;
	const ROW = 86;

	let host = $state<HTMLDivElement | null>(null);
	let full = $state(false);
	let auto = $state<Record<string, { x: number; y: number }> | null>(null);

	onMount(() => {
		const onChange = () => (full = document.fullscreenElement === host);
		document.addEventListener('fullscreenchange', onChange);
		return () => document.removeEventListener('fullscreenchange', onChange);
	});

	function toggleFull() {
		if (document.fullscreenElement) void document.exitFullscreen();
		else void host?.requestFullscreen?.();
	}

	function buildNodes(
		g: FlowGraph,
		lit: string[],
		pos: Record<string, { x: number; y: number }> | null,
	): Node[] {
		const byGroup = new Map<string, FlowGraph['nodes']>();
		for (const n of g.nodes) {
			const list = byGroup.get(n.group) ?? [];
			list.push(n);
			byGroup.set(n.group, list);
		}
		const out: Node[] = [];
		g.groups.forEach((grp, col) => {
			(byGroup.get(grp.id) ?? []).forEach((n, row) => {
				out.push({
					id: n.id,
					type: 'flow',
					position: pos?.[n.id] ?? { x: col * COL, y: row * ROW },
					data: { label: n.label, color: n.color ?? 'var(--steel)', active: lit.includes(n.id) },
				});
			});
		});
		return out;
	}

	const nodes = $derived.by(() => buildNodes(graph, highlight, auto));
	const edges = $derived.by(() =>
		graph.edges.map(
			(e, i): Edge => ({
				id: `e${i}`,
				source: e.from,
				target: e.to,
				label: e.label,
				type: 'smoothstep',
				markerEnd: MarkerType.ArrowClosed,
			}),
		),
	);
	const nodeTypes = { flow: FlowNode };
</script>

<div class="canvas" bind:this={host}>
	<SvelteFlow
		{nodes}
		{edges}
		{nodeTypes}
		fitView
		panOnScroll
		zoomOnScroll
		zoomOnPinch
		nodesDraggable={false}
		nodesConnectable={false}
		elementsSelectable={false}
		minZoom={0.3}
		maxZoom={1.8}
	>
		<Controls />
		<MiniMap
			pannable
			zoomable
			width={128}
			height={84}
			position="bottom-right"
			nodeBorderRadius={2}
			style="margin: 10px"
			class="mm"
		/>
		<Background variant={BackgroundVariant.Dots} />
		<Panel position="top-right">
			<div class="tools">
				<button type="button" onclick={() => (auto = autoLayout(graph))}>Auto layout</button>
				<button type="button" onclick={() => (auto = null)}>Reset</button>
				<button
					type="button"
					onclick={toggleFull}
					aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
				>
					{full ? 'Exit full screen' : 'Full screen'}
				</button>
			</div>
		</Panel>
	</SvelteFlow>
</div>

<style>
	.canvas {
		width: 100%;
		height: 100%;
		background: var(--die);
		/* Theme Svelte Flow's own variables to the site tokens. */
		--xy-edge-stroke: var(--steel);
		--xy-edge-stroke-selected: var(--signal);
		--xy-edge-label-background-color: transparent;
		--xy-edge-label-color: var(--steel);
		--xy-handle-background-color: var(--steel);
		--xy-handle-border-color: var(--die);
		--xy-minimap-background-color: var(--die);
		--xy-minimap-mask-background-color: color-mix(in oklab, var(--substrate) 70%, transparent);
		--xy-minimap-node-background-color: var(--hairline-strong);
		--xy-minimap-node-stroke-color: var(--hairline);
		--xy-controls-button-background-color: var(--die);
		--xy-controls-button-color: var(--steel);
		--xy-controls-button-border-color: var(--hairline);
		--xy-controls-button-background-color-hover: var(--sunken);
		--xy-controls-button-color-hover: var(--signal);
		--xy-attribution-background-color: transparent;
		--xy-background-color: var(--die);
		--xy-background-pattern-color: var(--hairline);
	}
	.canvas:fullscreen {
		width: 100vw;
		height: 100vh;
		background: var(--substrate);
	}
	.canvas :global(.svelte-flow__minimap) {
		border: 1px solid var(--hairline);
		border-radius: 8px;
		overflow: hidden;
	}
	.tools {
		display: flex;
		gap: 0.3rem;
	}
	.tools button {
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		background: var(--die);
		color: var(--steel);
		font-family: var(--font-data);
		font-size: 0.72rem;
		padding: 0.3rem 0.6rem;
		cursor: pointer;
	}
	.tools button:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
</style>
