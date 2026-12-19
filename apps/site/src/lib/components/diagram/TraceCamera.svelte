<script lang="ts">
	/**
	 * The trace camera. When the reader steps the trace or presses play, the
	 * viewport moves to the step's box instead of leaving them looking at the
	 * whole map. If the step has an arrival edge, the camera rides the line that
	 * edge is drawn on, so the move reads as following the flow; the first box
	 * has no incoming line, so it is centred straight away.
	 *
	 * The ride advances by time along the line's arc length under an ease, not by
	 * stepping fixed samples: the camera starts slow, peaks, and eases into the
	 * destination, so a dropped frame only moves it a little further and a bend
	 * is followed rather than cut. Its length comes from how far the camera pans
	 * and how much the zoom changes, so a short hop is quick and a long edge
	 * still arrives; the zoom runs on its own, slightly shorter clock.
	 *
	 * The read zoom comes from the node's measured box and the canvas, so the box
	 * takes about a third of the width: a wide fullscreen canvas makes a step
	 * larger, and the camera travels less screen distance per step for the same
	 * map. A manual pan or zoom by the reader cancels the ride in flight; the next
	 * step or play starts a fresh one. Reduced motion makes every move instant,
	 * with no riding.
	 *
	 * It lives inside Svelte Flow so it can use the flow handle, and it renders
	 * nothing on the canvas.
	 */
	import { untrack } from 'svelte';
	import { useNodes, useSvelteFlow } from '@xyflow/svelte';
	import {
		cornersFromPath,
		easeInOut,
		focusZoom,
		pointAtProgress,
		polylineLength,
		rideTiming,
		type CameraStop,
		type MoveRequest,
		type Point,
	} from './cameraPath';

	let {
		stops = [],
		request = null,
		reduced = false,
		container = null,
		laidOut = false,
		cancelKey = 0,
		maxZoom = 4,
	}: {
		stops?: CameraStop[];
		request?: MoveRequest | null;
		reduced?: boolean;
		container?: HTMLElement | null;
		laidOut?: boolean;
		cancelKey?: number;
		/** The map's own maximum zoom, so the read zoom never exceeds it. */
		maxZoom?: number;
	} = $props();

	const flow = useSvelteFlow();
	const nodes = useNodes();

	/** A slow, short ease onto a single box when it has no arrival line. */
	const FOCUS_MS = 400;
	/** A node with no measured box still reads at a sensible width. */
	const NODE_FALLBACK_W = 200;

	let raf = 0;
	let running = false;

	function cancel() {
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		running = false;
	}

	function clamp01(t: number): number {
		return !(t > 0) ? 0 : t > 1 ? 1 : t;
	}

	/** The centre of a node's box, in flow coordinates, or null when it has none. */
	function nodeCentre(id: string): Point | null {
		const list = nodes.current as Array<{
			id: string;
			position: Point;
			measured?: { width: number; height: number };
		}>;
		const node =
			list.find((n) => n.id === id) ?? (flow.getNode(id) as (typeof list)[number] | undefined);
		// A node can be found before it has a position or a measured box, so both
		// are guarded: a missing box means the camera focuses nothing rather than
		// reaching into an undefined point.
		if (!node || !node.position) return null;
		const w = node.measured?.width ?? 0;
		const h = node.measured?.height ?? 0;
		return { x: node.position.x + w / 2, y: node.position.y + h / 2 };
	}

	/** The measured width of a node's box, or 0 before it has one. */
	function nodeWidth(id: string): number {
		const list = nodes.current as Array<{
			id: string;
			measured?: { width: number; height: number };
		}>;
		const node =
			list.find((n) => n.id === id) ?? (flow.getNode(id) as (typeof list)[number] | undefined);
		return node?.measured?.width ?? 0;
	}

	/** The read zoom a step settles at, from the node's box and the viewport width. */
	function readZoom(id: string): number {
		return focusZoom({
			nodeWidth: nodeWidth(id) || NODE_FALLBACK_W,
			canvasWidth: container?.clientWidth ?? 0,
			max: maxZoom,
		});
	}

	function setCentre(centre: Point, zoom: number, duration = 0) {
		void flow.setCenter(centre.x, centre.y, { zoom, duration });
	}

	/** Settle the camera on one box at read zoom. */
	function focus(id: string) {
		const centre = nodeCentre(id);
		if (!centre) return;
		cancel();
		setCentre(centre, readZoom(id), reduced ? 0 : FOCUS_MS);
	}

	/** The corner points of the rendered path for an edge, or an empty list. */
	function edgeCorners(edgeId: string): Point[] {
		const el = container;
		if (!el) return [];
		let path: Element | null = null;
		for (const g of el.querySelectorAll('.svelte-flow__edge')) {
			if (g.getAttribute('data-id') === edgeId) {
				path = g.querySelector('path');
				break;
			}
		}
		const d = path?.getAttribute('d') ?? '';
		return d ? cornersFromPath(d) : [];
	}

	/**
	 * Ride the arrival edge's line to the destination box, bending with it. The
	 * camera's point is a function of the clock alone, so a dropped frame is just
	 * a little further along the same ease, never a skipped segment.
	 */
	function travelAlong(edgeId: string, toId: string) {
		cancel();
		const destination = nodeCentre(toId);
		if (!destination) return;
		const zoom = readZoom(toId);
		const corners = edgeCorners(edgeId);
		if (reduced || corners.length < 2) {
			setCentre(destination, zoom);
			return;
		}
		const startZoom = flow.getViewport().zoom;
		const { ms, zoomMs } = rideTiming(polylineLength(corners), zoom - startZoom);
		const started = performance.now();
		running = true;
		const step = (now: number) => {
			if (!running) return;
			const elapsed = now - started;
			// The animation-frame clock can land a hair before `started` was read,
			// so the progress is clamped to the ends. Left unclamped, a negative
			// value would read a point outside the line.
			const t = clamp01(elapsed / ms);
			const zt = clamp01(elapsed / zoomMs);
			const point = pointAtProgress(corners, easeInOut(t));
			// Ramp the zoom from wherever the map sits to the read zoom on its own,
			// slightly shorter clock, so the scale settles just before the pan and
			// the two do not finish on the same frame.
			const zoomNow = startZoom + (zoom - startZoom) * easeInOut(zt);
			setCentre(point, zoomNow);
			if (t < 1) raf = requestAnimationFrame(step);
			else running = false;
		};
		raf = requestAnimationFrame(step);
	}

	/** Move the camera to a stop: ride the arrival edge, or centre the box. */
	function move(index: number) {
		const stop = stops[index];
		if (!stop) return;
		if (stop.edgeId) travelAlong(stop.edgeId, stop.nodeId);
		else focus(stop.nodeId);
	}

	// The last nonce acted on, and whether the initial request has been seeded.
	// Seeding on the first ready run keeps the map at its whole-map fit when it
	// loads; only a reader move, which bumps the nonce, brings the camera in.
	let lastNonce = -1;
	let seeded = false;

	$effect(() => {
		const req = request;
		// Depending on cancelKey makes a reader pan or zoom run the cleanup and
		// stop the ride in flight; the unchanged nonce then starts no new move.
		void cancelKey;
		const ready = laidOut;
		if (!ready) return;
		if (!seeded) {
			// Seed once the map has laid out, so the map loads at its whole-map
			// fit and the first reader step is not swallowed as the seed.
			seeded = true;
			lastNonce = req?.nonce ?? -1;
			return;
		}
		if (!req) return;
		if (req.nonce === lastNonce) return;
		lastNonce = req.nonce;
		// The move reads the stops and the flow viewport; neither is a reason to
		// re-run the effect and cancel the ride, so read them untracked.
		untrack(() => move(req.index));
		return () => cancel();
	});

	/** Centre the camera on one box. Called by the map when a box is clicked. */
	export function focusNode(id: string) {
		focus(id);
	}
</script>
