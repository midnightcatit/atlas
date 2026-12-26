<script lang="ts">
	/**
	 * The graph canvas. It draws a small graph on the shared Svelte Flow engine,
	 * with the vertices laid out on a circle by the pure layout function, so the
	 * positions are known up front and nothing has to be measured to place a node.
	 * Each vertex is coloured by its state (idle, waiting, current, settled) and
	 * carries a badge when the step has one; each edge is coloured by its role
	 * (chosen, being considered, or untouched) and labelled with its weight when
	 * the graph is weighted.
	 *
	 * The canvas is presentational: the builder and the pathfinder own the data.
	 * It is imported only in the browser, because Svelte Flow measures nodes.
	 */
	import {
		SvelteFlow,
		Controls,
		Background,
		BackgroundVariant,
		MarkerType,
		Position,
		type Node,
		type Edge as FlowEdge,
		type NodeTypes,
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import { prefersReducedMotion } from '../motion';
	import { TRAVEL_MS } from './pacing';
	import { edgeKey, type Edge, type GraphSpec, type VertexState } from './model';
	import { layout } from './layout';
	import GraphVertex, { type VertexData } from './GraphVertex.svelte';

	let {
		vertices,
		edges,
		spec,
		states = {},
		labels = {},
		chosen = [],
		active = [],
		focus = [],
		height = 380,
		label = '',
		graphKey = '',
	}: {
		vertices: string[];
		edges: Edge[];
		spec: GraphSpec;
		states?: Record<string, VertexState>;
		labels?: Record<string, string>;
		chosen?: string[];
		active?: string[];
		/** Vertex ids to ring, for a pending operation's endpoints. */
		focus?: string[];
		height?: number;
		/** A plain description of the graph, read out for a reader who cannot see it. */
		label?: string;
		/**
		 * The graph's identity. Svelte Flow is remounted and re-fitted only when
		 * this changes (a new algorithm, or a switch of mode), so the view stays
		 * put and every node keeps its identity from step to step.
		 */
		graphKey?: string;
	} = $props();

	const nodeTypes: NodeTypes = { graphVertex: GraphVertex };
	const reduced = prefersReducedMotion();
	// How long a state change takes to settle. Reduced motion cancels the tween,
	// so a node fills or an edge colours in with no travel.
	const travel = reduced ? 0 : TRAVEL_MS;

	let root = $state<HTMLElement | null>(null);
	/** The canvas keeps the wheel for the page until the reader clicks it. */
	let interactive = $state(false);
	let fullscreen = $state(false);

	const laid = $derived(layout(vertices));
	const posById = $derived(new Map(laid.positions.map((p) => [p.id, p])));

	const nodes = $derived<Node<VertexData>[]>(
		vertices.map((v) => ({
			id: v,
			type: 'graphVertex',
			position: posById.get(v) ?? { x: 0, y: 0 },
			data: { label: v, badge: labels[v] ?? null, state: states[v] ?? 'idle', focused: focus.includes(v) },
			sourcePosition: Position.Bottom,
			targetPosition: Position.Top,
			draggable: false,
			focusable: false,
			ariaRole: 'presentation',
		})),
	);

	const flowEdges = $derived<FlowEdge[]>(
		edges.map((e) => {
			const k = edgeKey(spec, e.from, e.to);
			const isActive = active.includes(k);
			const isChosen = chosen.includes(k);
			const stroke = isActive ? 'var(--copper)' : isChosen ? 'var(--signal)' : 'var(--hairline-strong)';
			return {
				// The edge keeps one id for its whole life, so a state change colours
				// the same path in rather than replacing it.
				id: k,
				source: e.from,
				target: e.to,
				type: 'straight',
				animated: isActive && !reduced,
				markerEnd: spec.directed ? { type: MarkerType.ArrowClosed, color: stroke, width: 16, height: 16 } : undefined,
				label: spec.weighted ? String(e.weight) : undefined,
				labelStyle: 'font-family: var(--font-data); font-size: 11px;',
				labelBgStyle: 'fill: var(--sunken); fill-opacity: 0.9;',
				style: `stroke:${stroke}; stroke-width:${isActive || isChosen ? 2.4 : 1.5}`,
			};
		}),
	);

	function toggleFull() {
		if (document.fullscreenElement) {
			void document.exitFullscreen();
			return;
		}
		const el = root;
		if (el?.requestFullscreen) void el.requestFullscreen().catch(() => (fullscreen = true));
		else fullscreen = true;
	}

	function syncFull() {
		fullscreen = document.fullscreenElement === root;
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && fullscreen && !document.fullscreenElement) fullscreen = false;
	}
</script>

<svelte:window onkeydown={onKey} onfullscreenchange={syncFull} />

<div
	bind:this={root}
	class="graph-canvas"
	class:locked={!interactive}
	class:is-fullscreen={fullscreen}
	style={`height:${height}px; --graph-travel: ${travel}ms`}
	onpointerdown={() => (interactive = true)}
	onmouseleave={() => (interactive = false)}
	role="group"
	aria-label={label || 'Graph. Click to interact: scroll to zoom, drag to pan.'}
>
	<ul class="sr-only">
		{#each vertices as v (v)}
			<li>{v}{labels[v] !== undefined ? `, ${labels[v]}` : ''}{states[v] ? `, ${states[v]}` : ''}</li>
		{/each}
	</ul>
	<div class="stage">
		{#key graphKey}
			<SvelteFlow
				{nodes}
				edges={flowEdges}
				{nodeTypes}
				fitView
				fitViewOptions={{ padding: 0.28 }}
				nodesDraggable={false}
				nodesConnectable={false}
				elementsSelectable={false}
				selectNodesOnDrag={false}
				nodesFocusable={false}
				edgesFocusable={false}
				panOnScroll={false}
				panOnDrag={interactive}
				zoomOnScroll={interactive}
				zoomOnPinch={interactive}
				zoomOnDoubleClick={false}
				preventScrolling={interactive}
				minZoom={0.3}
				maxZoom={2.2}
				defaultMarkerColor={null}
			>
				<Background variant={BackgroundVariant.Dots} gap={22} size={1.4} />
				<Controls position="bottom-left" />
			</SvelteFlow>
		{/key}
		<button
			type="button"
			class="fs-btn"
			onclick={toggleFull}
			aria-label={fullscreen ? 'Exit full screen' : 'View the graph full screen'}
			title={fullscreen ? 'Exit full screen' : 'Full screen'}
		>
			{#if fullscreen}
				<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></svg>
			{:else}
				<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M21 16v3a2 2 0 0 1-2 2h-3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /></svg>
			{/if}
		</button>
	</div>
	{#if !interactive}
		<span class="lock-chip">Click to interact</span>
	{/if}
</div>

<style>
	/*
	 * Motion, in the same register as the structure builder. A node glides to its
	 * new position when the layout changes, and a node disc or an edge colours in
	 * over the travel time rather than switching at once. The travel is set to
	 * zero on the root under reduced motion, and the global reduced-motion rule
	 * clamps the rest.
	 */
	.graph-canvas :global(.svelte-flow__node) {
		transition: transform var(--graph-travel, 420ms) var(--ease-standard, ease);
	}
	.graph-canvas :global(.svelte-flow__edge-path) {
		transition:
			stroke var(--graph-travel, 420ms) var(--ease-standard, ease),
			stroke-width var(--graph-travel, 420ms) var(--ease-standard, ease);
	}

	.graph-canvas {
		position: relative;
		width: 100%;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		overflow: hidden;
		touch-action: none;
	}
	.graph-canvas.locked {
		touch-action: pan-y;
	}
	.graph-canvas.is-fullscreen {
		position: fixed;
		inset: 0;
		z-index: 60;
		height: 100svh !important;
		border: 0;
		border-radius: 0;
	}
	.graph-canvas:fullscreen {
		height: 100svh !important;
		border: 0;
		border-radius: 0;
	}
	.stage {
		position: absolute;
		inset: 0;
	}
	.fs-btn {
		position: absolute;
		top: 10px;
		right: 10px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border: 1px solid var(--hairline-strong);
		border-radius: 8px;
		background: var(--die);
		color: var(--ink);
		cursor: pointer;
	}
	.fs-btn:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.fs-btn:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
	}
	.lock-chip {
		position: absolute;
		left: 50%;
		bottom: 12px;
		transform: translateX(-50%);
		pointer-events: none;
		padding: 4px 11px;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		background: color-mix(in oklab, var(--die) 88%, transparent);
		color: var(--steel);
		font-size: 0.72rem;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
</style>
