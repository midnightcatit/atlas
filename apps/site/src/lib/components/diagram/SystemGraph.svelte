<script lang="ts">
	/**
	 * The system map canvas. It draws one `GraphView` and knows nothing about the
	 * tabs above it or the file the view came from: give it a view, it lays the
	 * nodes out and draws them.
	 *
	 * Layout is two passes. First the nodes render at provisional spots so Svelte
	 * Flow can measure them; then those measured sizes go to ELK in a web worker,
	 * and the returned positions are applied. Nothing is guessed.
	 *
	 * The palette is the diagram's own (see palette.ts), set as variables on the
	 * root so a theme change is one string swap and no node is rebuilt.
	 */
	import { setContext } from 'svelte';
	import type { Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import {
		SvelteFlow,
		Controls,
		MiniMap,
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
	import type { GraphNode, GraphNodeData, GraphView } from './types';
	import { GRAPH_FOCUS, type GraphFocus } from './focus';
	import { graphTheme } from './graphTheme.svelte';
	import { edgeKindColor, graphVars, xyflowVars } from './palette';
	import {
		createLayoutRunner,
		provisionalPositions,
		type LayoutInput,
		type LayoutNode,
		type LayoutPositions,
	} from './layout';
	import GraphNodeCard from './GraphNodeCard.svelte';
	import GraphLayoutBridge from './GraphLayoutBridge.svelte';
	import TraceCamera from './TraceCamera.svelte';
	import type { CameraStop, MoveRequest } from './cameraPath';

	let {
		view,
		onNode,
		onPane,
		focusedId = null,
		onClose,
		fill = false,
		edgeLabels = false,
		stops = [],
		request = null,
		fullscreen = $bindable(false),
		trace = undefined,
	}: {
		view: GraphView;
		onNode: (node: GraphNode) => void;
		/** Click on empty canvas: clear any focus. */
		onPane?: () => void;
		focusedId?: string | null;
		onClose?: () => void;
		/** Fill the parent's height instead of the inline clamp. Used by the
		 * full-screen overlay, where the canvas should take the space left. */
		fill?: boolean;
		/** Draw every edge's label, not only the one under the pointer. The
		 * concept map turns this on so its arrows read as relationships at a
		 * glance; a figure with long condition labels leaves it off. */
		edgeLabels?: boolean;
		/** When a map carries a trace, the camera's stops; empty leaves the map
		 *  as it was, with no camera wired. */
		stops?: CameraStop[];
		/** A one-shot camera move, fired when the reader steps the trace. */
		request?: MoveRequest | null;
		/** The fullscreen state, bindable so a caller can hide its below-canvas
		 *  trace control while this map owns the screen. */
		fullscreen?: boolean;
		/** The fullscreen trace row, drawn inside the canvas and shown only in
		 *  fullscreen, where the canvas is the fullscreen element. */
		trace?: Snippet;
	} = $props();

	const theme = graphTheme();
	const reduced = $derived(prefersReducedMotion.current);

	const runner = createLayoutRunner();
	$effect(() => () => runner.dispose());

	const nodeTypes: NodeTypes = { system: GraphNodeCard };

	// Per-view caches so switching back to a laid-out view is instant.
	let positionsByView = $state.raw<Record<string, LayoutPositions>>({});
	let sizesByView = $state.raw<Record<string, LayoutNode[]>>({});
	let engineByView = $state.raw<Record<string, 'elk' | 'fallback'>>({});
	let hoveredId = $state<string | null>(null);
	let localFocusId = $state<string | null>(null);
	/**
	 * The canvas does not capture the wheel until the reader clicks it. Scrolling
	 * past a map should scroll the page, not zoom the map by accident; the overlay
	 * is the affordance that says "click me to interact". It re-locks on mouse-leave.
	 */
	let interactive = $state(false);
	/** Bumped when the fullscreen state changes, so the layout re-runs for the new size. */
	let relayoutTick = $state(0);

	let root = $state<HTMLElement | null>(null);
	let aspect = $state(1.6);
	let canvasW = $state(900);
	let dirMode = $state<'auto' | 'TB' | 'LR'>('auto');
	// The camera is present only when the map carries a trace; the cancel key
	// bumps on a reader pan or zoom, which stops a ride in flight.
	let userMoveTick = $state(0);
	let camera = $state<{ focusNode: (id: string) => void } | null>(null);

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

	// Zoom in until a node fills about 80% of the canvas width, rather than a
	// number picked by hand, so a small map is readable at full size.
	const NODE_W = 220;
	const maxZoom = $derived(Math.max(1.5, (0.8 * canvasW) / NODE_W));

	/** Longest-path depth: the number of layers the graph flows through. */
	function longestDepth(v: GraphView): number {
		const ids = new Set(v.nodes.map((n) => n.id));
		const indeg = new Map(v.nodes.map((n) => [n.id, 0]));
		const next = new Map<string, string[]>(v.nodes.map((n) => [n.id, []]));
		for (const e of v.edges) {
			if (!ids.has(e.from) || !ids.has(e.to)) continue;
			next.get(e.from)?.push(e.to);
			indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1);
		}
		const depth = new Map(v.nodes.map((n) => [n.id, 0]));
		const rem = new Map(indeg);
		const queue = v.nodes.filter((n) => (indeg.get(n.id) ?? 0) === 0).map((n) => n.id);
		while (queue.length) {
			const id = queue.shift() as string;
			for (const to of next.get(id) ?? []) {
				depth.set(to, Math.max(depth.get(to) ?? 0, (depth.get(id) ?? 0) + 1));
				rem.set(to, (rem.get(to) ?? 1) - 1);
				if ((rem.get(to) ?? 0) === 0) queue.push(to);
			}
		}
		return Math.max(1, ...[...depth.values()]);
	}

	/**
	 * Pick the direction whose bounding box best matches the container's shape.
	 * A deep, narrow graph (a chain) fills a tall container top to bottom and a
	 * wide one left to right; a broad graph does the opposite. Comparing the
	 * aspect of each candidate layout to the container picks the better fit.
	 */
	function autoDirection(v: GraphView, containerAspect: number): 'TB' | 'LR' {
		const depth = longestDepth(v);
		const breadth = Math.max(1, Math.ceil(v.nodes.length / depth));
		const NW = 220, NH = 96, LG = 72, NG = 52;
		const distort = (w: number, h: number) => Math.abs(Math.log(w / h / containerAspect));
		const tb = distort(breadth * (NW + NG), depth * (NH + LG));
		const lr = distort(depth * (NW + LG), breadth * (NH + NG));
		// Prefer left to right unless the container is clearly tall: a chain folded
		// left to right reads as a snake, while one folded top to bottom tends to
		// cross itself with a long return edge.
		return tb + 0.6 <= lr ? 'TB' : 'LR';
	}

	// A manual override wins; in auto mode the container's shape decides, so the
	// graph fills the canvas it is given rather than a fixed axis.
	const dir = $derived(dirMode !== 'auto' ? dirMode : autoDirection(view, aspect));
	const horizontal = $derived(dir === 'LR');
	// Positions are cached per view, direction mode, and size, so flipping
	// direction relayouts and switching back is instant. The mode, not the
	// resolved axis, is in the key, because auto folds the graph and a manual
	// direction does not even when they land on the same axis.
	const viewKey = $derived(`${view.id}:${dirMode}:${relayoutTick}`);

	const provisional = $derived(provisionalPositions(view.nodes.map((n) => n.id)));
	const positions = $derived(positionsByView[viewKey] ?? provisional);
	const laidOut = $derived(view.nodes.length === 0 || !!positionsByView[viewKey]);
	const engine = $derived(engineByView[viewKey] ?? null);
	const sizesById = $derived.by(() => {
		const sizes = sizesByView[viewKey];
		return sizes ? new Map(sizes.map((s) => [s.id, s])) : null;
	});

	/**
	 * Tab order should follow the map as it reads on screen, not the order the
	 * data happens to list. Sort nodes by the axis the layout flows along first
	 * (x when horizontal, y when vertical) and the other axis second. The drawn
	 * positions are untouched; only the button list is reordered.
	 */
	const orderedNodes = $derived.by(() => {
		const pos = positions;
		return [...view.nodes]
			.map((node, index) => ({ node, index }))
			.sort((a, b) => {
				const pa = pos[a.node.id] ?? { x: 0, y: 0 };
				const pb = pos[b.node.id] ?? { x: 0, y: 0 };
				const lead = horizontal ? pa.x - pb.x : pa.y - pb.y;
				if (lead !== 0) return lead;
				const cross = horizontal ? pa.y - pb.y : pa.x - pb.x;
				if (cross !== 0) return cross;
				return a.index - b.index;
			})
			.map((entry) => entry.node);
	});

	/** Cycle the layout direction: auto, then horizontal, then vertical. */
	function cycleDir() {
		dirMode = dirMode === 'auto' ? 'LR' : dirMode === 'LR' ? 'TB' : 'auto';
	}

	/** Re-run the layout for the new size whenever the fullscreen state changes. */
	function setFull(next: boolean) {
		fullscreen = next;
		relayoutTick += 1;
	}

	function syncFull() {
		setFull(document.fullscreenElement === root);
	}

	/**
	 * Fullscreen via the Fullscreen API, which moves the element to the browser's
	 * top layer: it escapes any transformed ancestor and is sized to the screen, so
	 * the layout can re-fit for the new size. The fixed overlay is the fallback for
	 * when the API is unavailable or refused.
	 */
	function toggleFull() {
		// The browser's fullscreen element is the source of truth: exit that first,
		// so a click always leaves fullscreen in one press.
		if (document.fullscreenElement) {
			void document.exitFullscreen();
			return;
		}
		if (fullscreen) {
			setFull(false);
			return;
		}
		const el = root;
		if (el?.requestFullscreen) {
			void el.requestFullscreen().catch(() => setFull(true));
		} else {
			setFull(true);
		}
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && fullscreen) setFull(false);
	}

	const activeId = $derived(hoveredId ?? localFocusId ?? focusedId ?? null);
	const focusId = $derived(focusedId ?? null);
	const neighborSet = $derived(neighborsOf(view, activeId));

	const focus: GraphFocus = {
		get activeId() {
			return activeId;
		},
		get focusedId() {
			return focusId;
		},
		isNeighbor: (id) => neighborSet.has(id),
		isEdgeActive: (from, to) => activeId !== null && (from === activeId || to === activeId),
		isEdgeDimmed: (from, to) => focusId !== null && from !== focusId && to !== focusId,
		setLocalFocus: (id) => {
			localFocusId = id;
		},
		clearLocalFocus: (id) => {
			if (localFocusId === id) localFocusId = null;
		},
	};
	setContext(GRAPH_FOCUS, focus);

	const fitIds = $derived(focusId ? [focusId, ...neighborsOf(view, focusId)] : []);

	const nodes = $derived<Node<GraphNodeData>[]>(
		orderedNodes.map((node) => {
			const size = sizesById?.get(node.id);
			return {
				id: node.id,
				type: 'system',
				position: positions[node.id] ?? { x: 0, y: 0 },
				data: { node },
				measured: size ? { width: size.width, height: size.height } : undefined,
				sourcePosition: horizontal ? Position.Right : Position.Bottom,
				targetPosition: horizontal ? Position.Left : Position.Top,
				draggable: false,
				focusable: false,
				ariaRole: 'presentation',
			};
		}),
	);

	const edges = $derived<Edge[]>(
		view.edges.map((edge, i) => {
			const color = edgeKindColor(theme.current, edge.kind);
			const active = focus.isEdgeActive(edge.from, edge.to);
			return {
				id: `${edge.from}->${edge.to}:${i}`,
				source: edge.from,
				target: edge.to,
				type: 'smoothstep',
				animated: !reduced,
				markerEnd: { type: MarkerType.ArrowClosed, color },
				// The label is the long condition, so by default it shows only on
				// the edge you are on. A map whose edges are the point turns
				// labels on for every edge, so the relationship reads at a glance.
				label: edgeLabels || active ? edge.label : undefined,
				labelStyle: 'font-family: var(--font-data); font-size: 10px;',
				style: focus.isEdgeDimmed(edge.from, edge.to)
					? `opacity:0.16; stroke:${color}`
					: active
						? `stroke:${color}; stroke-width:2.25`
						: `stroke:${color}`,
			};
		}),
	);

	async function handleMeasured(target: GraphView, sizes: LayoutNode[]) {
		const input: LayoutInput = {
			direction: dir,
			edgeRouting: 'POLYLINE',
			nodes: sizes,
			edges: target.edges.map((edge) => ({ from: edge.from, to: edge.to })),
			aspect,
			// Auto folds a long chain to fit the canvas; a manual direction lays the
			// graph out one way, however wide or tall that gets, and the fit just
			// zooms out to show all of it.
			wrap: dirMode === 'auto',
		};
		const result = await runner.layout(input);
		sizesByView = { ...sizesByView, [viewKey]: sizes };
		positionsByView = { ...positionsByView, [viewKey]: result.positions };
		engineByView = { ...engineByView, [viewKey]: result.engine };
	}

	function neighborsOf(target: GraphView, id: string | null): Set<string> {
		const set = new Set<string>();
		if (!id) return set;
		for (const edge of target.edges) {
			if (edge.from === id) set.add(edge.to);
			else if (edge.to === id) set.add(edge.from);
		}
		return set;
	}
</script>

<svelte:window onkeydown={onKey} onfullscreenchange={syncFull} />

<div
	bind:this={root}
	class="sg-graph"
	class:sg-fill={fill}
	class:sg-locked={!interactive}
	class:sg-fullscreen={fullscreen}
	style="{graphVars(theme.current)};{xyflowVars(theme.current)}"
	data-engine={engine ?? 'pending'}
	onpointerdown={() => (interactive = true)}
	onmouseleave={() => (interactive = false)}
	role="group"
	aria-label={view.lede || view.title || 'Diagram. Click to interact: scroll to zoom, drag to pan.'}
>
	<!-- A plain text list of what the map shows, so a screen reader gets the
	     nodes and their notes without the canvas. -->
	<ul class="sr-only">
		{#each orderedNodes as node (node.id)}
			<li>{node.label}{#if node.note} ({node.note}){/if}</li>
		{/each}
	</ul>
	<div class="sg-stage" class:is-ready={laidOut}>
		{#key dir}
			<SvelteFlow
			{nodes}
			{edges}
			{nodeTypes}
			forceColorMode={theme.current}
			onnodeclick={({ node }) => {
				// A traced map follows the box on click; a plain map keeps its
				// own click handler, so the concept map and browse are untouched.
				if (stops.length) {
					camera?.focusNode(node.id);
					return;
				}
				onNode(node.data.node);
			}}
			onpaneclick={() => onPane?.()}
			onnodepointerenter={({ node }) => (hoveredId = node.id)}
			onnodepointerleave={({ node }) => (hoveredId = hoveredId === node.id ? null : hoveredId)}
			onmovestart={() => (userMoveTick += 1)}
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
			minZoom={0.2}
			maxZoom={maxZoom}
			fitView={false}
			defaultMarkerColor={null}
		>
			<Background variant={BackgroundVariant.Dots} gap={22} size={1.4} />
			<Controls position="bottom-left" />
			<MiniMap pannable zoomable position="bottom-right" />
			<GraphLayoutBridge
				{view}
				{laidOut}
				{reduced}
				{focusedId}
				{fitIds}
				layoutKey={viewKey}
				{fullscreen}
				{maxZoom}
				container={root}
				onMeasured={handleMeasured}
			/>
			{#if stops.length}
				<TraceCamera
					bind:this={camera}
					{stops}
					{request}
					{reduced}
					container={root}
					{laidOut}
					{maxZoom}
					cancelKey={userMoveTick}
				/>
			{/if}
			<Panel position="top-right">
				<div class="sg-panel">
					<button
						type="button"
						class="sg-btn sg-btn-text"
						onclick={cycleDir}
						aria-label="Layout direction: {dirMode === 'auto' ? 'automatic' : dirMode === 'LR' ? 'horizontal' : 'vertical'}. Click to change."
						title="Direction: {dirMode === 'auto' ? 'Auto' : dirMode === 'LR' ? 'Horizontal' : 'Vertical'}"
					>
						<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v18" /><path d="m3 7 4-4 4 4" /><path d="M17 21V3" /><path d="m21 17-4 4-4-4" /></svg>
						<span>{dirMode === 'auto' ? 'Auto' : dirMode === 'LR' ? 'Horiz' : 'Vert'}</span>
					</button>
					<button
						type="button"
						class="sg-btn"
						onclick={toggleFull}
						aria-label={fullscreen ? 'Exit full screen' : 'View the map full screen'}
						title={fullscreen ? 'Exit full screen' : 'Full screen'}
					>
						{#if fullscreen}
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></svg>
						{:else}
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M21 16v3a2 2 0 0 1-2 2h-3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /></svg>
						{/if}
					</button>
					{#if onClose}
						<button type="button" class="sg-btn sg-leave" onclick={onClose}>Close the map</button>
					{/if}
				</div>
			</Panel>
			{#if fullscreen && trace}
				<Panel position="bottom-center">
					{@render trace()}
				</Panel>
			{/if}
		</SvelteFlow>
		{/key}
	</div>
	{#if !interactive && laidOut && view.nodes.length > 0}
		<span class="sg-lock-chip">Click to interact</span>
	{/if}
	{#if view.nodes.length === 0}
		<p class="sg-status">This view has no nodes yet.</p>
	{:else if !laidOut}
		<p class="sg-status" role="status">Laying out the map</p>
	{/if}
</div>

<style>
	.sg-graph {
		position: relative;
		width: 100%;
		height: clamp(22rem, 60svh, 42rem);
		border: 1px solid var(--g-hairline);
		border-radius: 12px;
		background: var(--g-surface);
		color: var(--g-ink);
		overflow: hidden;
		touch-action: none;

		/* While locked, a vertical swipe on the canvas scrolls the page, the same
		   deal the wheel gets. Only an unlocked canvas owns the whole gesture. */
		&.sg-locked {
			touch-action: pan-y;
		}
	}

	/* In the full-screen overlay the canvas takes the space the flex column
	   leaves, rather than the inline clamp that suits a page. */
	.sg-graph.sg-fill {
		height: 100%;
	}

	.sg-stage {
		position: absolute;
		inset: 0;
	}

	.sg-stage:not(.is-ready) {
		visibility: hidden;
	}

	.sg-status {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		margin: 0;
		color: var(--g-note);
		font-size: 0.8125rem;
	}

	/*
	 * The locked state is a hint, not a layer: the canvas keeps the wheel for the
	 * page until the reader interacts, and the chip only says so. It never covers
	 * the canvas, so the map's own controls stay clickable while locked.
	 */
	.sg-lock-chip {
		position: absolute;
		left: 50%;
		bottom: 14px;
		z-index: 5;
		transform: translateX(-50%);
		pointer-events: none;
		padding: 5px 12px;
		border: 1px solid var(--g-hairline);
		border-radius: 999px;
		background: color-mix(in oklab, var(--g-surface) 88%, transparent);
		color: var(--g-note);
		font-size: 0.75rem;
		backdrop-filter: blur(2px);
	}

	.sg-panel {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	/* The fullscreen trace row sits above the "Click to interact" chip at the
	   bottom centre, so both stay readable and neither covers the other. */
	:global(.sg-graph .svelte-flow__panel.bottom.center) {
		margin-bottom: 2.5rem;
	}

	.sg-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 36px;
		min-width: 36px;
		padding: 0;
		border: 1px solid var(--g-hairline);
		border-radius: 8px;
		background: var(--g-surface);
		color: var(--g-ink);
		font-size: 0.8125rem;
		cursor: pointer;
	}

	.sg-btn:hover {
		border-color: var(--g-focus-ring);
	}

	.sg-btn.sg-leave {
		min-width: 0;
		padding: 0 12px;
	}

	.sg-btn.sg-btn-text {
		min-width: 0;
		gap: 6px;
		padding: 0 10px;
	}

	/* The real fullscreen element fills the screen; the fixed overlay below is the
	   fallback when the Fullscreen API is unavailable or refused. */
	.sg-graph:fullscreen {
		width: 100vw;
		height: 100svh;
		border: 0;
		border-radius: 0;
	}

	.sg-graph.sg-fullscreen {
		position: fixed;
		inset: 0;
		z-index: 60;
		width: 100vw;
		height: 100svh;
		border: 0;
		border-radius: 0;
	}

	/*
	 * The minimap is the least important element on the canvas: hide it until the
	 * map is fullscreen, so it never sits on top of a node. In fullscreen there is
	 * room for it and it earns its place.
	 */
	.sg-graph :global(.svelte-flow__minimap) {
		display: none;
	}
	.sg-graph:fullscreen :global(.svelte-flow__minimap) {
		display: block;
	}
</style>
