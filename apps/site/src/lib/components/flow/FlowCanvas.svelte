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
	import type { FlowGraph } from './types';

	/**
	 * The Svelte Flow canvas. Client-only, because Flow measures nodes to lay them
	 * out. Nodes are placed in columns by group, in the order given, so the reading
	 * direction is the direction of the flow. A fullscreen control sits beside the
	 * zoom controls, so a diagram can fill the screen and come back.
	 */
	let { graph, highlight = [] }: { graph: FlowGraph; highlight?: string[] } = $props();

	const COL = 250;
	const ROW = 86;

	let host = $state<HTMLDivElement | null>(null);
	let full = $state(false);

	onMount(() => {
		const onChange = () => (full = document.fullscreenElement === host);
		document.addEventListener('fullscreenchange', onChange);
		return () => document.removeEventListener('fullscreenchange', onChange);
	});

	function toggleFull() {
		if (document.fullscreenElement) {
			void document.exitFullscreen();
		} else {
			void host?.requestFullscreen?.();
		}
	}

	function buildNodes(g: FlowGraph, lit: string[]): Node[] {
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
					position: { x: col * COL, y: row * ROW },
					data: { label: n.label, color: n.color ?? 'var(--steel)', active: lit.includes(n.id) },
				});
			});
		});
		return out;
	}

	const nodes = $derived.by(() => buildNodes(graph, highlight));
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
		<MiniMap pannable zoomable />
		<Background variant={BackgroundVariant.Dots} />
		<Panel position="top-right">
			<button
				type="button"
				class="fs"
				onclick={toggleFull}
				aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
			>
				{full ? 'Exit full screen' : 'Full screen'}
			</button>
		</Panel>
	</SvelteFlow>
</div>

<style>
	.canvas {
		width: 100%;
		height: 100%;
		background: var(--die);
		/* Theme Svelte Flow's own variables to the site tokens, so edges, labels,
		   handles, the minimap, and the controls read as part of the page and the
		   default label box is not a dark square on hover. */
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
	.fs {
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		background: var(--die);
		color: var(--steel);
		font-family: var(--font-data);
		font-size: 0.72rem;
		padding: 0.3rem 0.6rem;
		cursor: pointer;
	}
	.fs:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
</style>
