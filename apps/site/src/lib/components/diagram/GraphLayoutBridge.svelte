<script lang="ts" generics="T">
	/**
	 * The measured-size pass. It lives inside Svelte Flow so it can read the
	 * store: once every node has a real width and height, it hands those sizes
	 * back to the canvas, which lays them out with ELK and positions the nodes.
	 * It also owns the viewport fit, re-fitting when the view, the focused node,
	 * or the canvas size changes.
	 *
	 * Generic over the view token, so both the concept map and the design map can
	 * reuse it: the bridge only carries the view back to `onMeasured`, it never
	 * reads a field off it.
	 */
	import { useNodesInitialized, useNodes, useSvelteFlow } from '@xyflow/svelte';
	import type { LayoutNode } from './layout';
	import { fullscreenFitZoom } from './fitZoom';

	let {
		view,
		laidOut,
		reduced,
		focusedId,
		fitIds,
		layoutKey,
		container,
		onMeasured,
		sizeKey = undefined,
		onBounds = undefined,
		fullscreen = false,
		maxZoom = 4,
	}: {
		view: T;
		laidOut: boolean;
		reduced: boolean;
		focusedId: string | null;
		fitIds: string[];
		/** Changes whenever the layout changes, so the fit re-runs even on a cached one. */
		layoutKey: string;
		container: HTMLElement | null;
		onMeasured: (view: T, sizes: LayoutNode[]) => void;
		/** Changes when the canvas it fits into changes size, so the fit re-runs. */
		sizeKey?: string | number;
		/** Reports the drawn extent (flow coordinates) just before a whole-graph fit. */
		onBounds?: (bounds: { width: number; height: number }) => void;
		/** When the map owns the screen, the whole-graph fit blends the width
		 *  and height fits instead of filling the height, so a wide map's ends
		 *  stay in the first view. */
		fullscreen?: boolean;
		/** The map's own maximum zoom, so the fullscreen fit never exceeds it. */
		maxZoom?: number;
	} = $props();

	const initialized = useNodesInitialized();
	const nodes = useNodes();
	const flow = useSvelteFlow();

	$effect(() => {
		if (!initialized.current || laidOut) return;
		const sizes: LayoutNode[] = nodes.current.map((node) => ({
			id: node.id,
			width: node.measured?.width ?? 0,
			height: node.measured?.height ?? 0,
		}));
		if (sizes.length === 0 || sizes.some((s) => !s.width || !s.height)) return;
		onMeasured(view, sizes);
	});

	/**
	 * Fit the viewport to the drawing. Svelte Flow's own fit measures only the
	 * nodes, so an edge that loops above or beside the outermost node is cut off
	 * on load. This measures the node boxes and the edge paths together, so the
	 * whole picture is visible at once.
	 */
	$effect(() => {
		if (!initialized.current || !laidOut) return;
		const key = layoutKey;
		const focus = focusedId;
		const ids = fitIds;
		const size = sizeKey;
		const isFull = fullscreen;
		const maxZ = maxZoom;
		const duration = reduced ? 0 : 320;
		const el = container;
		void key;
		void size;
		const frame = requestAnimationFrame(() => {
			// A second frame: the new positions have to be committed to the store
			// before the bounds can be measured, or the graph clips at the edges.
			requestAnimationFrame(() => {
				const target = focus && ids.length ? new Set(ids) : null;
				let minX = Infinity;
				let minY = Infinity;
				let maxX = -Infinity;
				let maxY = -Infinity;
				const grow = (x: number, y: number, w: number, h: number) => {
					if (!Number.isFinite(x) || !Number.isFinite(y) || w <= 0 || h <= 0) return;
					minX = Math.min(minX, x);
					minY = Math.min(minY, y);
					maxX = Math.max(maxX, x + w);
					maxY = Math.max(maxY, y + h);
				};

				for (const node of nodes.current) {
					if (target && !target.has(node.id)) continue;
					grow(
						node.position.x,
						node.position.y,
						node.measured?.width ?? 0,
						node.measured?.height ?? 0,
					);
				}
				// Edge paths live in the viewport's coordinate space, so their boxes
				// are directly comparable to the node boxes. Only needed for the
				// whole-graph fit, not a focused one.
				if (!target && el) {
					for (const path of el.querySelectorAll<SVGGraphicsElement>('.svelte-flow__edge path')) {
						try {
							const b = path.getBBox();
							grow(b.x, b.y, b.width, b.height);
						} catch {
							// A path with no geometry yet; skip it.
						}
					}
				}

				if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) {
					void flow.fitView({ padding: 0.2, duration });
					return;
				}
				const bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
				if (!target) onBounds?.({ width: bounds.width, height: bounds.height });

				// The whole-graph fit on a wide map fits to the width and leaves
				// the height empty. In fullscreen the map has room to draw larger,
				// but a plain cover fit fills the height and crops the width hard:
				// on a wide map the first view shows only its middle and the ends
				// sit off screen. So the fullscreen fit blends the width-fit and
				// the height-fit, taking their geometric mean: neither axis is
				// cropped much harder than the other. That draws nodes and lines
				// larger than the page while keeping a good part of the map's
				// width, and its ends, in the first view. The blend sits between a
				// contain fit (the whole map) and a cover fit (fill both axes), so
				// it is never smaller than the page's own fit. A focused fit stays
				// a plain contain, so a single node's neighbourhood is not cropped.
				if (!target && isFull && el) {
					const vw = el.clientWidth;
					const vh = el.clientHeight;
					if (vw > 0 && vh > 0) {
						const zoom = fullscreenFitZoom({
							viewportWidth: vw,
							viewportHeight: vh,
							mapWidth: bounds.width,
							mapHeight: bounds.height,
							maxZoom: maxZ,
						});
						const cx = bounds.x + bounds.width / 2;
						const cy = bounds.y + bounds.height / 2;
						void flow.setViewport(
							{ x: vw / 2 - cx * zoom, y: vh / 2 - cy * zoom, zoom },
							{ duration },
						);
						return;
					}
				}
				void flow.fitBounds(bounds, { padding: 0.12, duration });
			});
		});
		return () => cancelAnimationFrame(frame);
	});
</script>
