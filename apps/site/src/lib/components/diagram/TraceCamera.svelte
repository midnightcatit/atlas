<script lang="ts">
	/**
	 * The trace camera. When the reader steps the trace or presses play, the
	 * viewport moves to the step's box instead of leaving them looking at the
	 * whole map. If the step has an arrival edge, the camera rides the line that
	 * edge is drawn on, so the move reads as following the flow; the first box
	 * has no incoming line, so it is centred straight away.
	 *
	 * The ride is capped, so a wrapped or very long edge never drags: past the
	 * cap the camera stops riding the line and cuts straight to the destination.
	 * A manual pan or zoom by the reader cancels the ride in flight; the next
	 * step or play starts a fresh one. Reduced motion makes every move instant,
	 * with no riding.
	 *
	 * It lives inside Svelte Flow so it can use the flow handle, and it renders
	 * nothing on the canvas.
	 */
	import { untrack } from 'svelte';
	import { useNodes, useSvelteFlow } from '@xyflow/svelte';
	import {
		cameraRide,
		cornersFromPath,
		rideSample,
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
	}: {
		stops?: CameraStop[];
		request?: MoveRequest | null;
		reduced?: boolean;
		container?: HTMLElement | null;
		laidOut?: boolean;
		cancelKey?: number;
	} = $props();

	const flow = useSvelteFlow();
	const nodes = useNodes();

	/** The read zoom a step settles at: close enough to read one box, not into it. */
	const FOCUS_ZOOM = 1.2;
	/** A slow, short ease onto a single box. */
	const FOCUS_MS = 400;
	/** Flow units the camera covers per millisecond while riding a line. */
	const RIDE_SPEED = 1.6;
	/** The longest a ride may run before the tail is cut straight. */
	const RIDE_CAP_MS = 450;
	/** A floor so a tiny edge is a settle, not a flicker. */
	const RIDE_MIN_MS = 180;
	/** How much of a capped ride is spent on the straight leg to the destination. */
	const STRAIGHT_MS = 140;
	/** One sample stands for about a frame. */
	const FRAME_MS = 16;

	let raf = 0;
	let running = false;

	function cancel() {
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		running = false;
	}

	/** The centre of a node's box, in flow coordinates, or null when it has none. */
	function nodeCentre(id: string): Point | null {
		const list = nodes.current as Array<{
			id: string;
			position: Point;
			measured?: { width: number; height: number };
		}>;
		const node = list.find((n) => n.id === id) ?? (flow.getNode(id) as (typeof list)[number] | undefined);
		// A node can be found before it has a position or a measured box, so both
		// are guarded: a missing box means the camera focuses nothing rather than
		// reaching into an undefined point.
		if (!node || !node.position) return null;
		const w = node.measured?.width ?? 0;
		const h = node.measured?.height ?? 0;
		return { x: node.position.x + w / 2, y: node.position.y + h / 2 };
	}

	function setCentre(centre: Point, zoom: number) {
		void flow.setCenter(centre.x, centre.y, { zoom, duration: 0 });
	}

	/** Settle the camera on one box at read zoom. */
	function focus(id: string) {
		const centre = nodeCentre(id);
		if (!centre) return;
		cancel();
		void flow.setCenter(centre.x, centre.y, {
			zoom: FOCUS_ZOOM,
			duration: reduced ? 0 : FOCUS_MS,
		});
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

	/** Ride the arrival edge's line to the destination box, bending with it. */
	function travelAlong(edgeId: string, toId: string) {
		cancel();
		const destination = nodeCentre(toId);
		if (!destination) return;
		const corners = edgeCorners(edgeId);
		if (reduced || corners.length < 2) {
			setCentre(destination, FOCUS_ZOOM);
			return;
		}
		const ride = cameraRide(corners, {
			speed: RIDE_SPEED,
			capMs: RIDE_CAP_MS,
			minMs: RIDE_MIN_MS,
			frameMs: FRAME_MS,
			straightMs: STRAIGHT_MS,
		});
		const startZoom = flow.getViewport().zoom;
		const ms = Math.max(1, ride.ms);
		const started = performance.now();
		running = true;
		const step = (now: number) => {
			if (!running) return;
			// The animation-frame clock can land a hair before `started` was read,
			// so progress is clamped to the ends. Left unclamped, a negative value
			// would index before the first centre and read an undefined point.
			const t = (now - started) / ms;
			const p = !(t > 0) ? 0 : t > 1 ? 1 : t;
			const sample = rideSample(ride.centers, p);
			if (!sample) {
				// No centres to ride: settle on the destination rather than throw.
				running = false;
				setCentre(destination, FOCUS_ZOOM);
				return;
			}
			// Ramp the zoom from wherever the map sits to the read zoom, so the
			// ride settles as it arrives rather than jumping scale at the start.
			const zoom = startZoom + (FOCUS_ZOOM - startZoom) * p;
			const { from, to, t: f } = sample;
			setCentre({ x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f }, zoom);
			if (p < 1) raf = requestAnimationFrame(step);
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
