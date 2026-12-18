/**
 * The geometry behind the trace camera. When the reader steps the trace or
 * presses play, the map rides the line the flow arrives on: these helpers turn
 * that line into the points the camera visits, and cap the ride so a wrapped or
 * very long edge never drags. Pure and I/O-free, so the ride math is cheap to
 * test and easy to read.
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

/** How the camera crosses a line: fast enough to read, capped so a long or
 *  wrapped edge never drags, with a floor so a tiny edge is not a flicker. */
export interface RideOptions {
	/** Flow units the camera covers per millisecond. */
	speed: number;
	/** The longest a ride may run, in milliseconds. */
	capMs: number;
	/** A floor on a short ride, in milliseconds. */
	minMs: number;
	/** How much time one sample stands for, in milliseconds. */
	frameMs: number;
	/** When the line is longer than the cap can ride, how much of the cap is
	 *  spent on the straight leg to the destination, in milliseconds. */
	straightMs: number;
}

export interface Ride {
	/** Camera centres, one per sample; the last is the destination. */
	centers: Point[];
	/** How long the ride runs, in milliseconds. */
	ms: number;
	/** True when the line was longer than the cap could ride, so the tail is
	 *  a straight move to the destination rather than a continuation of the line. */
	capped: boolean;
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

/** Re-space a polyline into exactly `count` points, ends included. */
function resampleCount(points: Point[], count: number): Point[] {
	const corners = dedupe(points);
	if (corners.length <= 1) return corners.slice();
	const n = Math.max(2, Math.floor(count));
	return samplePolyline(corners, polylineLength(corners) / (n - 1));
}

/** The sub-polyline up to `length` along the line, so a rider stops at the cap. */
function prefixToLength(points: Point[], length: number): Point[] {
	const out: Point[] = [points[0]!];
	let travelled = 0;
	for (let i = 1; i < points.length; i++) {
		const a = points[i - 1]!;
		const b = points[i]!;
		const seg = segmentLength(a, b);
		if (travelled + seg <= length) {
			out.push(b);
			travelled += seg;
			continue;
		}
		const t = (length - travelled) / seg;
		out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
		break;
	}
	return out;
}

/**
 * The camera ride along a line. Within the cap the camera visits the whole line,
 * evenly and never faster than `speed`, so the move reads as following the flow.
 * Past the cap the line is too long to ride in time: the camera rides the part
 * it can, then cuts straight to the destination over `straightMs`, so a wrapped
 * or very long edge arrives on time instead of dragging.
 */
export function cameraRide(points: Point[], opts: RideOptions): Ride {
	const corners = dedupe(points);
	if (corners.length < 2) {
		return { centers: corners.length ? corners.slice() : [{ x: 0, y: 0 }], ms: 0, capped: false };
	}
	const total = polylineLength(corners);
	if (total <= 0) return { centers: [corners[0]!], ms: 0, capped: false };

	const frameMs = opts.frameMs > 0 ? opts.frameMs : 16;
	const maxLen = opts.speed * opts.capMs;
	const destination = corners[corners.length - 1]!;

	if (total <= maxLen) {
		const ms = Math.min(opts.capMs, Math.max(opts.minMs, total / opts.speed));
		const count = Math.max(2, Math.round(ms / frameMs) + 1);
		return { centers: resampleCount(corners, count), ms, capped: false };
	}

	// The line is longer than the cap. Ride what fits, then go straight in.
	const lineMs = Math.max(0, opts.capMs - opts.straightMs);
	const lineLen = opts.speed * lineMs;
	const prefix = prefixToLength(corners, lineLen);
	const count = Math.max(2, Math.round(lineMs / frameMs) + 1);
	const centers = resampleCount(prefix, count);
	const from = centers[centers.length - 1]!;
	const legCount = Math.max(2, Math.round(opts.straightMs / frameMs) + 1);
	for (let k = 1; k < legCount; k++) {
		const t = k / (legCount - 1);
		centers.push({ x: from.x + (destination.x - from.x) * t, y: from.y + (destination.y - from.y) * t });
	}
	const end = centers[centers.length - 1]!;
	if (end.x !== destination.x || end.y !== destination.y) centers.push(destination);
	return { centers, ms: opts.capMs, capped: true };
}

/**
 * One sample of a ride at a given progress: the two centres to blend and the
 * factor between them. The progress is clamped to [0, 1], so a frame whose clock
 * lands before the ride starts, or past its end, reads a real centre rather than
 * an undefined one. A non-finite or non-positive progress reads the first centre.
 * An empty ride has no sample.
 */
export function rideSample(
	centers: Point[],
	progress: number,
): { from: Point; to: Point; t: number } | null {
	const count = centers.length;
	if (count === 0) return null;
	const p = !(progress > 0) ? 0 : progress > 1 ? 1 : progress;
	const at = p * (count - 1);
	const i0 = Math.min(count - 1, Math.max(0, Math.floor(at)));
	const i1 = Math.min(count - 1, i0 + 1);
	return { from: centers[i0]!, to: centers[i1]!, t: at - i0 };
}
