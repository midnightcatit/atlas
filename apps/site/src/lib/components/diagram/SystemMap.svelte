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
		type EdgeTypes,
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import type { DesignGraph, NodeRole } from '@m2m/curriculum';
	import TraceMap from '$lib/components/interactive/TraceMap.svelte';
	import TraceMini from '$lib/components/interactive/TraceMini.svelte';
	import { GRAPH_FOCUS, type GraphFocus } from './focus';
	import { GRAPH_TRACE, type GraphTrace } from './traceContext';
	import { edgeKey, traceStops } from './trace';
	import { graphTheme } from './graphTheme.svelte';
	import { graphVars, xyflowVars } from './palette';
	import {
		createLayoutRunner,
		provisionalPositions,
		type LayoutInput,
		type LayoutNode,
		type LayoutPositions,
	} from './layout';
	import { placeEdgeLabels, type Box, type LabelEdge, type Point } from './labelPlacement';
	import { placeAnnotation } from './annotationPlacement';
	import SystemMapNode from './SystemMapNode.svelte';
	import SystemEdge from './SystemEdge.svelte';
	import GraphLayoutBridge from './GraphLayoutBridge.svelte';
	import TraceCamera from './TraceCamera.svelte';
	import type { CameraStop, MoveRequest } from './cameraPath';

	type MapNodeData = { node: DesignGraph['nodes'][number] };

	let { graph, direction = 'LR' }: { graph: DesignGraph; direction?: 'LR' | 'TB' } = $props();

	const theme = graphTheme();
	const reduced = $derived(prefersReducedMotion.current);

	const runner = createLayoutRunner();
	$effect(() => () => runner.dispose());

	const nodeTypes: NodeTypes = { role: SystemMapNode };
	const edgeTypes: EdgeTypes = { system: SystemEdge };

	let positions = $state.raw<LayoutPositions>({});
	let sizes = $state.raw<Record<string, { w: number; h: number }>>({});
	let engine = $state<'elk' | 'fallback' | null>(null);
	let hoveredId = $state<string | null>(null);
	let localFocusId = $state<string | null>(null);

	// The play control's walk through the graph in flow order, and the stop it is
	// on. The map lights that stop's node and arrival edges; -1 means no walk.
	const stops = $derived(traceStops(graph));
	let traceIndex = $state(0);
	$effect(() => {
		// A new map starts the walk over.
		void graph;
		traceIndex = 0;
	});
	const currentStop = $derived(traceIndex >= 0 ? stops[traceIndex] : undefined);
	const traceEdgeIds = $derived(new Set(currentStop?.edgeIds ?? []));
	// The play control walks the stops; each step names its node and what happens.
	// The node id keys the step, since a design can have several nodes whose label
	// repeats, such as three followers or three participants.
	const traceSteps = $derived(
		stops.map((stop) => ({ id: stop.nodeId, title: stop.title, detail: stop.detail })),
	);
	// What the camera rides to. A stop's first arrival edge is the line the flow
	// comes in on; the opening box has none, so the camera just centres it.
	const cameraStops = $derived<CameraStop[]>(
		stops.map((stop) => ({ nodeId: stop.nodeId, edgeId: stop.edgeIds[0] ?? null })),
	);
	// Each reader step or play is a one-shot move request; the nonce makes a
	// repeated request still register. A reader pan or zoom bumps the cancel key.
	let moveReq = $state<MoveRequest>({ index: 0, nonce: 0 });
	let userMoveTick = $state(0);
	let camera = $state<{ focusNode: (id: string) => void } | null>(null);
	// The below-canvas trace control, and its playing state. The fullscreen row
	// drives the same control through these, so the walk and the timer stay one.
	type TraceControl = {
		toggle: () => void;
		stepBy: (delta: number) => void;
		goTo: (i: number) => void;
	};
	let traceControl = $state<TraceControl | null>(null);
	let tracePlaying = $state(false);
	function onTraceStep(index: number) {
		moveReq = { index, nonce: moveReq.nonce + 1 };
	}

	// The label bounds are measured against the real font, so re-measure once it
	// is loaded and the derived anchors rebuild.
	let fontTick = $state(0);
	$effect(() => {
		if (typeof document === 'undefined') return;
		let alive = true;
		void document.fonts?.ready.then(() => {
			if (alive) fontTick++;
		});
		return () => {
			alive = false;
		};
	});

	let root = $state<HTMLElement | null>(null);
	let canvasW = $state(900);
	// The canvas height, set from the drawn content once the map is laid out, so
	// a short graph gets a short canvas and a tall one stops at the ceiling. Null
	// until the first fit, when the CSS fallback clamp holds.
	let canvasH = $state<number | null>(null);
	const CANVAS_MIN = 12 * 16;
	const CANVAS_MAX = 46 * 16;
	const CANVAS_MARGIN = 28;

	$effect(() => {
		const el = root;
		if (!el) return;
		const update = () => {
			canvasW = el.clientWidth;
		};
		update();
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	});

	/**
	 * Size the canvas to the content it holds. The fit scales the drawn bounds to
	 * the canvas width, so the height the drawing needs is its own height times
	 * that scale; a short graph then gets a short canvas instead of a band of
	 * empty space, and a tall one stops at the ceiling. The bridge re-fits when
	 * the height changes, so the drawing always fills the canvas.
	 */
	function setCanvasFromBounds(bounds: { width: number; height: number }) {
		if (bounds.width <= 0 || bounds.height <= 0) return;
		const scale = canvasW / bounds.width;
		const target = Math.round(
			Math.min(CANVAS_MAX, Math.max(CANVAS_MIN, bounds.height * scale + CANVAS_MARGIN * 2)),
		);
		if (canvasH === null || Math.abs(target - canvasH) > 1) canvasH = target;
	}

	const NODE_W = 200;
	const maxZoom = $derived(Math.max(1.4, (0.8 * canvasW) / NODE_W));

	// The same chrome as every other map on the site: the canvas keeps the wheel
	// for the page until the reader clicks it, and fullscreen sizes the map to the
	// screen and re-fits it there.
	let interactive = $state(false);
	let fullscreen = $state(false);
	let relayoutTick = $state(0);

	function setFull(next: boolean) {
		fullscreen = next;
		relayoutTick += 1;
	}
	function syncFull() {
		setFull(document.fullscreenElement === root);
	}
	function toggleFull() {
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

	const trace: GraphTrace = {
		get nodeId() {
			return currentStop?.nodeId ?? null;
		},
		get active() {
			return currentStop !== undefined;
		},
	};
	setContext(GRAPH_TRACE, trace);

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

	/**
	 * The two faces an edge runs between: the sides that point at each other, so
	 * a forward edge and its response share one midpoint in the gap between the
	 * nodes, and the placer can split their labels either side of that line.
	 */
	function facePoints(from: string, to: string): { source: Point; target: Point } | null {
		const sp = positions[from];
		const ss = sizes[from];
		const tp = positions[to];
		const ts = sizes[to];
		if (!sp || !ss || !tp || !ts) return null;
		if (direction === 'LR') {
			const forward = sp.x <= tp.x;
			return {
				source: { x: forward ? sp.x + ss.w : sp.x, y: sp.y + ss.h / 2 },
				target: { x: forward ? tp.x : tp.x + ts.w, y: tp.y + ts.h / 2 },
			};
		}
		const forward = sp.y <= tp.y;
		return {
			source: { x: sp.x + ss.w / 2, y: forward ? sp.y + ss.h : sp.y },
			target: { x: tp.x + ts.w / 2, y: forward ? tp.y : tp.y + ts.h },
		};
	}

	/** The real size of a label, measured against the font it is drawn in. */
	function measureLabel(text: string): { w: number; h: number } {
		if (typeof document === 'undefined') return { w: text.length * 7 + 20, h: 22 };
		const el = document.createElement('span');
		el.className = 'sm-label-measure';
		el.textContent = text;
		document.body.appendChild(el);
		const rect = el.getBoundingClientRect();
		el.remove();
		// A small slack so a rounding error never lets a label touch a node.
		return { w: Math.ceil(rect.width) + 4, h: Math.ceil(rect.height) + 2 };
	}

	// One anchor per edge, so no label lands on a node or on another label. The
	// anchor sits in the gap between the two nodes, which the flow spacing keeps
	// wider than the widest label, and steps off the line when it must. Kept in
	// flow coordinates, the same space the nodes are laid out in.
	const labelAnchors = $derived.by<Record<string, Point>>(() => {
		void fontTick;
		const pos = positions;
		if (Object.keys(pos).length === 0) return {};
		const boxes: Box[] = [];
		for (const node of graph.nodes) {
			const p = pos[node.id];
			const s = sizes[node.id];
			if (p && s) boxes.push({ x: p.x, y: p.y, w: s.w, h: s.h });
		}
		const labelEdges: LabelEdge[] = [];
		graph.edges.forEach((edge, i) => {
			const points = facePoints(edge.from, edge.to);
			if (!points) return;
			const size = measureLabel(edge.label);
			labelEdges.push({
				id: edgeKey(edge.from, edge.to, i),
				source: points.source,
				target: points.target,
				width: size.w,
				height: size.h,
			});
		});
		return placeEdgeLabels(boxes, labelEdges);
	});

	const edges = $derived<Edge[]>(
		graph.edges.map((edge, i) => {
			const color = edgeColor[edge.kind] ?? 'var(--g-edge)';
			const key = edgeKey(edge.from, edge.to, i);
			const traced = traceEdgeIds.has(key);
			const active = focus.isEdgeActive(edge.from, edge.to);
			const dimmed = trace.active && !traced && !active;
			// A traced edge is the flow arriving, so it is the heaviest line and
			// keeps full opacity; while the walk runs the rest fade back.
			const stroke = traced
				? `stroke:${color}; stroke-width:3; opacity:1`
				: active
					? `stroke:${color}; stroke-width:2.25`
					: `stroke:${color}${dimmed ? '; opacity:0.28' : ''}`;
			return {
				id: key,
				source: edge.from,
				target: edge.to,
				type: 'system',
				animated: !reduced && edge.kind === 'async',
				markerEnd: { type: MarkerType.ArrowClosed, color },
				label: edge.label,
				labelStyle: 'font-family: var(--font-data); font-size: 10px;',
				data: { anchor: labelAnchors[key] },
				style: stroke,
			};
		}),
	);

	const layoutKey = $derived(
		`${direction}:${graph.nodes.length}:${graph.edges.length}:${relayoutTick}`,
	);

	const annotationIds = $derived(
		new Set(graph.nodes.filter((node) => node.annotation).map((node) => node.id)),
	);

	async function handleMeasured(_graph: DesignGraph, measured: LayoutNode[]) {
		const sizeMap: Record<string, { w: number; h: number }> = {};
		for (const node of measured) sizeMap[node.id] = { w: node.width, h: node.height };
		sizes = sizeMap;

		// The annotation nodes are free text beside a store, not steps in the
		// flow, so they are held out of the layout. They are placed beside their
		// store only where that spot is clear of every node: the old fixed offset
		// landed on a node in the next band. If no side clears, the annotation
		// moves past the whole graph, so it can never overlap a node.
		const byId = new Map(graph.nodes.map((node) => [node.id, node]));
		const real = measured.filter((node) => !annotationIds.has(node.id));
		const input: LayoutInput = {
			direction,
			edgeRouting: 'POLYLINE',
			nodes: real.map((node) => ({
				id: node.id,
				width: node.width,
				height: node.height,
				partition: byId.get(node.id)?.partition,
			})),
			edges: graph.edges
				.filter((edge) => !annotationIds.has(edge.from) && !annotationIds.has(edge.to))
				.map((edge) => ({ from: edge.from, to: edge.to })),
			// No wrapping: the flow reads straight left to right. The wider node
			// and layer spacing leaves room for the edge labels between the boxes.
			wrap: false,
			options: {
				'elk.layered.spacing.nodeNodeBetweenLayers': '176',
				'elk.spacing.nodeNode': '96',
				'elk.layered.spacing.edgeNodeBetweenLayers': '52',
				'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
			},
		};
		const result = await runner.layout(input);
		const next: LayoutPositions = { ...result.positions };

		const boxes: Box[] = [];
		for (const node of real) {
			const p = next[node.id];
			const s = sizeMap[node.id];
			if (p && s) boxes.push({ x: p.x, y: p.y, w: s.w, h: s.h });
		}
		for (const node of measured) {
			if (!annotationIds.has(node.id)) continue;
			const targetId = byId.get(node.id)?.beside;
			const storePos = targetId ? next[targetId] : undefined;
			const storeSize = targetId ? sizeMap[targetId] : undefined;
			const own = sizeMap[node.id];
			if (!storePos || !storeSize || !own) {
				next[node.id] = { x: 0, y: 0 };
				continue;
			}
			const spot = placeAnnotation(
				{ x: storePos.x, y: storePos.y, w: storeSize.w, h: storeSize.h },
				own,
				boxes,
			);
			next[node.id] = spot;
			// The placed annotation is an obstacle too, so a second annotation
			// beside the same store never lands on the first.
			boxes.push({ x: spot.x, y: spot.y, w: own.w, h: own.h });
		}

		positions = next;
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

	// The legend key, derived from the roles this map actually uses, in the order
	// the shapes read. A role no node carries is left out, so the key matches the
	// map instead of listing all six every time.
	const legend = $derived.by(() => {
		const order: NodeRole[] = ['client', 'service', 'store', 'cache', 'queue', 'external'];
		const present = new Set<NodeRole>(
			graph.nodes.filter((node) => !node.annotation).map((node) => node.role ?? 'service'),
		);
		return order.filter((role) => present.has(role)).map((role) => ({ key: role, label: role }));
	});
</script>

<svelte:window onkeydown={onKey} onfullscreenchange={syncFull} />

<div class="sm-shell">
	<div
		bind:this={root}
		class="sm-graph"
		class:sm-locked={!interactive}
		class:sm-fullscreen={fullscreen}
		style="{graphVars(theme.current)};{xyflowVars(theme.current)};{canvasH === null
			? ''
			: `--sm-canvas-h:${canvasH}px`}"
		data-engine={engine ?? 'pending'}
		role="group"
		aria-label="System design map. Click to interact: scroll to zoom, drag to pan."
		onpointerdown={() => (interactive = true)}
		onmouseleave={() => (interactive = false)}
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
				{edgeTypes}
				forceColorMode={theme.current}
				onnodepointerenter={({ node }) => (hoveredId = node.id)}
				onnodepointerleave={({ node }) => (hoveredId = hoveredId === node.id ? null : hoveredId)}
				onnodeclick={({ node }) => camera?.focusNode(node.id)}
				onmovestart={() => (userMoveTick += 1)}
				nodesDraggable={false}
				nodesConnectable={false}
				elementsSelectable={false}
				nodesFocusable={false}
				edgesFocusable={false}
				panOnScroll={false}
				panOnDrag={interactive}
				zoomOnScroll={interactive}
				zoomOnPinch={interactive}
				preventScrolling={interactive}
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
					{fullscreen}
					{maxZoom}
					sizeKey={`${canvasW}:${canvasH ?? 0}`}
					onBounds={setCanvasFromBounds}
					container={root}
					onMeasured={handleMeasured}
				/>
				<TraceCamera
					bind:this={camera}
					stops={cameraStops}
					request={moveReq}
					{reduced}
					container={root}
					{laidOut}
					{maxZoom}
					cancelKey={userMoveTick}
				/>
				<Panel position="top-right">
					<div class="sm-panel">
						<div class="sm-legend">
							{#each legend as l (l.key)}
								<span class="sm-key" data-role={l.key}>{l.label}</span>
							{/each}
						</div>
						<button
							type="button"
							class="sm-btn"
							title={fullscreen ? 'Exit full screen' : 'Full screen'}
							aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
							onclick={toggleFull}
						>
							{#if fullscreen}
								<svg
									width="14"
									height="14"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
									><path
										d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"
									/></svg
								>
							{:else}
								<svg
									width="14"
									height="14"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
									><path
										d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"
									/></svg
								>
							{/if}
						</button>
					</div>
				</Panel>
				{#if fullscreen && stops.length > 1}
					<Panel position="bottom-center">
						<TraceMini
							index={traceIndex}
							last={traceSteps.length - 1}
							playing={tracePlaying}
							label="Trace the request path"
							current={traceSteps[traceIndex]}
							ontoggle={() => traceControl?.toggle()}
							onstep={(delta) => traceControl?.stepBy(delta)}
							ongoTo={(i) => traceControl?.goTo(i)}
						/>
					</Panel>
				{/if}
			</SvelteFlow>
		</div>
		{#if !interactive && laidOut && graph.nodes.length > 0}
			<span class="sm-lock-chip">Click to interact</span>
		{/if}
		{#if graph.nodes.length === 0}
			<p class="sm-status">This map has no nodes yet.</p>
		{:else if !laidOut}
			<p class="sm-status" role="status">Laying out the map</p>
		{/if}
	</div>

	{#if stops.length > 1}
		<div class="sm-trace" inert={fullscreen ? true : undefined}>
			<TraceMap
				bind:this={traceControl}
				steps={traceSteps}
				bind:index={traceIndex}
				bind:playing={tracePlaying}
				onstep={onTraceStep}
				label="Trace the request path"
			/>
		</div>
	{/if}
</div>

<style>
	.sm-shell {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.sm-graph {
		position: relative;
		width: 100%;
		/* The height follows the drawn content, set once the map is laid out;
		   the clamp is only the fallback before the first fit. */
		height: var(--sm-canvas-h, clamp(24rem, 62svh, 46rem));
		border: 1px solid var(--g-hairline);
		border-radius: var(--radius-lg);
		background: var(--g-surface);
		color: var(--g-ink);
		overflow: hidden;
		touch-action: none;
	}
	/* While locked, a vertical swipe scrolls the page, the same deal the wheel gets. */
	.sm-graph.sm-locked {
		touch-action: pan-y;
	}
	/* The real fullscreen element fills the screen; the fixed overlay is the fallback. */
	.sm-graph:fullscreen,
	.sm-graph.sm-fullscreen {
		width: 100vw;
		height: 100svh;
		border: 0;
		border-radius: 0;
	}
	.sm-graph.sm-fullscreen {
		position: fixed;
		inset: 0;
		z-index: 60;
	}
	/* The hint never covers the canvas, and the controls stay above it. */
	.sm-lock-chip {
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
	.sm-panel {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.sm-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.75rem;
		height: 1.75rem;
		padding: 0;
		border: 1px solid var(--g-hairline);
		border-radius: var(--radius);
		background: var(--g-surface);
		color: var(--g-ink);
		cursor: pointer;
	}
	.sm-btn:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	:global(.sm-graph .svelte-flow__panel) {
		z-index: 6;
	}
	/* The fullscreen trace row sits above the "Click to interact" chip at the
	   bottom centre, so both stay readable and neither covers the other. */
	:global(.sm-graph .svelte-flow__panel.bottom.center) {
		margin-bottom: 2.5rem;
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
	.sm-trace {
		padding: 0.9rem 1rem 1rem;
		border: 1px solid var(--g-hairline);
		border-radius: var(--radius-lg);
		background: var(--g-surface);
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

	/* The edge label is portaled out of this component, so it is styled globally.
	   A surface chip with a hairline, the same look as a node card, so it reads
	   clearly over the line and over a neighbouring label. */
	:global(.sm-graph .svelte-flow__edge-label) {
		padding: 2px 7px;
		border: 1px solid var(--g-hairline);
		border-radius: var(--radius);
		background: var(--g-surface);
		color: var(--g-ink);
		font-family: var(--font-data);
		font-size: 10px;
		line-height: 1.5;
		/* Long interfaces wrap rather than clip: a label is the whole point of the
		   edge, so it gets to be read in full, and the measurement twin below uses
		   the same box so the placement math agrees with what is drawn. */
		white-space: normal;
		max-width: 14rem;
		text-align: center;
		overflow-wrap: anywhere;
		box-sizing: border-box;
		box-shadow: 0 1px 2px rgba(15, 18, 24, 0.06);
	}

	/* An offscreen twin of the label, used to measure a label before it is drawn. */
	:global(.sm-label-measure) {
		position: absolute;
		left: -9999px;
		top: 0;
		visibility: hidden;
		pointer-events: none;
		padding: 2px 7px;
		border: 1px solid var(--g-hairline);
		border-radius: var(--radius);
		font-family: var(--font-data);
		font-size: 10px;
		line-height: 1.5;
		white-space: normal;
		max-width: 14rem;
		text-align: center;
		overflow-wrap: anywhere;
		box-sizing: border-box;
	}
</style>
