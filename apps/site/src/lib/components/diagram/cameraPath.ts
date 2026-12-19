/**
 * The geometry behind the trace camera. When the reader steps the trace or
 * presses play, the map rides the line the flow arrives on. These helpers turn
 * that line into the point the camera sits on, given how far through the ride
 * the clock has run, and pick the read zoom and the ride time from the node and
 * the viewport. The ride advances by time along the line's arc length under an
 * ease, so distance per unit time is steady and a dropped frame only moves the
 * camera a little further rather than skipping a whole segment. Pure and
 * I/O-free, so the ride math is cheap to test and easy to read.
 */

export interface Point {
	x: number;
	y: number;
}

/** One stop the camera can be asked to visit: a box, and the edge the flow
 *  arrives on. The first box has no incoming line, so its `edgeId` is null. */
export interface CameraStop {
	nodeId: string;
	edgeId: string | null;
}

/** A one-shot move, fired when the reader steps the trace or presses play. The
 *  `nonce` is what makes a repeat request count, so stepping to the same box
 *  twice still moves the camera. */
export interface MoveRequest {
	index: number;
	nonce: number;
}

function dedupe(points: Point[]): Point[] {
	const out: Point[] = [];
	for (const point of points) {
		const last = out[out.length - 1];
		if (!last || last.x !== point.x || last.y !== point.y) out.push(point);
	}
	return out;
}

function segmentLength(a: Point, b: Point): number {
	return Math.hypot(b.x - a.x, b.y - a.y);
}

/** The total length of a polyline, corner to corner. */
export function polylineLength(points: Point[]): number {
	let total = 0;
	for (let i = 1; i < points.length; i++) total += segmentLength(points[i - 1]!, points[i]!);
	return total;
}

/**
 * Evenly spaced points along a polyline of corner points, both ends included.
 * The spacing is arc length, so the points ride the bends of the line rather
 * than cutting across them. A non-positive spacing returns just the two ends,
 * so a caller can never loop.
 */
export function samplePolyline(points: Point[], spacing: number): Point[] {
	const corners = dedupe(points);
	if (corners.length <= 1) return corners.slice();
	const first = corners[0]!;
	const last = corners[corners.length - 1]!;
	if (!(spacing > 0)) return [first, last];
	const total = polylineLength(corners);
	if (total <= 0) return [first];

	const out: Point[] = [first];
	let travelled = 0;
	let next = spacing;
	for (let i = 1; i < corners.length; i++) {
		const a = corners[i - 1]!;
		const b = corners[i]!;
		const seg = segmentLength(a, b);
		if (seg <= 0) continue;
		while (next < travelled + seg - 1e-9 && next < total - 1e-9) {
			const t = (next - travelled) / seg;
			out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
			next += spacing;
		}
		travelled += seg;
	}
	out.push(last);
	return out;
}

/** Evenly spaced points along the straight line from a to b, both ends included. */
export function sampleLine(a: Point, b: Point, spacing: number): Point[] {
	return samplePolyline([a, b], spacing);
}

/**
 * The corner points of an SVG path, from its `d` attribute. It reads the
 * absolute and relative move, line, horizontal, vertical, quadratic and cubic
 * forms and the close command, taking each curve's end point as the corner, so
 * a smooth-step edge's rounded bend is followed closely enough to ride.
 */
export function cornersFromPath(d: string): Point[] {
	const out: Point[] = [];
	const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:[eE][-+]?\d+)?/g);
	if (!tokens) return out;
	let cur: Point = { x: 0, y: 0 };
	let start: Point = cur;
	let cmd = '';
	let i = 0;
	const num = (): number => Number(tokens[i++]);

	while (i < tokens.length) {
		const token = tokens[i]!;
		if (/[a-zA-Z]/.test(token)) {
			cmd = token;
			i++;
		}
		const upper = cmd.toUpperCase();
		const rel = cmd !== upper;
		switch (upper) {
			case 'M':
			case 'L': {
				if (i + 1 >= tokens.length) return out;
				const x = num();
				const y = num();
				cur = rel ? { x: cur.x + x, y: cur.y + y } : { x, y };
				out.push({ ...cur });
				if (upper === 'M') {
					start = { ...cur };
					// A pair after a move is a line, not another move.
					cmd = rel ? 'l' : 'L';
				}
				break;
			}
			case 'H': {
				if (i >= tokens.length) return out;
				const x = num();
				cur = { x: rel ? cur.x + x : x, y: cur.y };
				out.push({ ...cur });
				break;
			}
			case 'V': {
				if (i >= tokens.length) return out;
				const y = num();
				cur = { x: cur.x, y: rel ? cur.y + y : y };
				out.push({ ...cur });
				break;
			}
			case 'Q': {
				if (i + 3 >= tokens.length) return out;
				num();
				num();
				const x = num();
				const y = num();
				cur = rel ? { x: cur.x + x, y: cur.y + y } : { x, y };
				out.push({ ...cur });
				break;
			}
			case 'C': {
				if (i + 5 >= tokens.length) return out;
				for (let k = 0; k < 4; k++) num();
				const x = num();
				const y = num();
				cur = rel ? { x: cur.x + x, y: cur.y + y } : { x, y };
				out.push({ ...cur });
				break;
			}
			case 'Z': {
				cur = { ...start };
				out.push({ ...cur });
				// Nothing to consume, so drop the command to keep the loop moving.
				cmd = '';
				break;
			}
			default:
				i++;
				break;
		}
	}
	return out;
}

/**
 * A symmetric ease-in-out over [0, 1]: slow at the ends, fastest in the middle,
 * so the camera starts and stops gently rather than snapping in or out. The
 * progress is clamped, so a clock that lands before the ride starts or past its
 * end reads a real fraction.
 */
export function easeInOut(t: number): number {
	const p = !(t > 0) ? 0 : t > 1 ? 1 : t;
	return p * p * (3 - 2 * p);
}

/**
 * The point at `progress` of the way along a polyline by arc length, both ends
 * included. The distance is measured corner to corner, so the point rides the
 * bends of the line rather than cutting across them. A non-finite or
 * out-of-range progress is clamped to the line's ends, and an empty line reads
 * the origin, so a missing path is never an undefined point.
 */
export function pointAtProgress(points: Point[], progress: number): Point {
	const corners = dedupe(points);
	if (corners.length === 0) return { x: 0, y: 0 };
	const first = corners[0]!;
	if (corners.length === 1) return { ...first };
	const total = polylineLength(corners);
	if (total <= 0) return { ...first };
	const p = !(progress > 0) ? 0 : progress > 1 ? 1 : progress;
	const target = p * total;
	let travelled = 0;
	for (let i = 1; i < corners.length; i++) {
		const a = corners[i - 1]!;
		const b = corners[i]!;
		const seg = segmentLength(a, b);
		if (seg <= 0) continue;
		if (travelled + seg >= target) {
			const t = (target - travelled) / seg;
			return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
		}
		travelled += seg;
	}
	return { ...corners[corners.length - 1]! };
}

/** How a ride is timed. */
export interface RideTiming {
	/** How long the ride runs, in milliseconds. */
	ms: number;
	/** How long the zoom takes, in milliseconds; it leads the pan by `zoomLead`. */
	zoomMs: number;
}

export interface RideTimingOptions {
	/** The shortest a ride may run, so a short hop is a settle, not a flicker. */
	minMs: number;
	/** The longest a ride may run, so a long edge never drags. */
	maxMs: number;
	/** Milliseconds added per flow unit of pan. */
	msPerUnit: number;
	/** Milliseconds added per unit of zoom change. */
	msPerZoom: number;
	/** The fraction of the ride the zoom finishes ahead of the pan. */
	zoomLead: number;
}

export const RIDE_TIMING_DEFAULTS: RideTimingOptions = {
	minMs: 320,
	maxMs: 900,
	msPerUnit: 1.8,
	msPerZoom: 90,
	zoomLead: 0.15,
};

/**
 * How long a ride runs, from how far the camera pans and how much the zoom
 * changes: a short hop settles near `minMs`, a long one is capped at `maxMs`.
 * The zoom runs on its own clock, `zoomLead` shorter than the pan, so the two
 * do not finish on the same frame.
 */
export function rideTiming(
	distance: number,
	zoomChange: number,
	opts: Partial<RideTimingOptions> = {},
): RideTiming {
	const o = { ...RIDE_TIMING_DEFAULTS, ...opts };
	const d = Number.isFinite(distance) && distance > 0 ? distance : 0;
	const z = Number.isFinite(zoomChange) ? Math.abs(zoomChange) : 0;
	const ms = Math.min(o.maxMs, Math.max(o.minMs, d * o.msPerUnit + z * o.msPerZoom));
	const lead = o.zoomLead > 0 ? Math.min(1, o.zoomLead) : 0;
	return { ms, zoomMs: Math.max(1, ms * (1 - lead)) };
}

export interface FocusZoomOptions {
	/** The node's measured width, in flow units. */
	nodeWidth: number;
	/** The canvas width, in screen pixels. */
	canvasWidth: number;
	/** The share of the canvas the node's box should take. Defaults to a third. */
	fraction?: number;
	/** The smallest read zoom, so a tiny node stays readable. Defaults to 1. */
	min?: number;
	/** The largest zoom, matching the map's own. */
	max: number;
}

/**
 * The read zoom for a step: choose it so the node's box takes about `fraction`
 * of the canvas width, then hold it between `min` and the map's `max`. A wider
 * canvas gives a larger zoom for the same node, the fullscreen win: the map uses
 * the room it has rather than a fixed zoom. A node with no measured width falls
 * back to the floor rather than a divide by zero.
 */
export function focusZoom(opts: FocusZoomOptions): number {
	const fraction = opts.fraction ?? 1 / 3;
	const min = opts.min ?? 1;
	if (!(opts.nodeWidth > 0) || !(opts.canvasWidth > 0)) return min;
	const target = (opts.canvasWidth * fraction) / opts.nodeWidth;
	return Math.max(min, Math.min(opts.max, target));
}
