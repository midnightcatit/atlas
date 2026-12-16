/**
 * Where each edge label goes on the design map, so no label lands on a node or
 * on another label. The layout engine places nodes; this places the handful of
 * labels on top of them, in the same flow coordinates.
 *
 * It is pure and deterministic: given the node boxes, the edges, and the size of
 * each label, it returns one anchor per edge. The caller converts an anchor to
 * the label's top-left corner by subtracting half its width and height.
 */

export interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

export interface LabelEdge {
	id: string;
	/** The two handle points the edge connects, in flow coordinates. */
	source: { x: number; y: number };
	target: { x: number; y: number };
	/** The measured size of this edge's label. */
	width: number;
	height: number;
}

export interface Point {
	x: number;
	y: number;
}

/** How far a label is kept clear of a node box and of another label. */
const MARGIN = 4;
/** The clearance between a label and the line it belongs to. */
const LINE_GAP = 8;

function overlaps(a: Box, b: Box, margin: number): boolean {
	return (
		a.x - margin < b.x + b.w &&
		a.x + a.w + margin > b.x &&
		a.y - margin < b.y + b.h &&
		a.y + a.h + margin > b.y
	);
}

function boxAt(center: Point, width: number, height: number): Box {
	return { x: center.x - width / 2, y: center.y - height / 2, w: width, h: height };
}

function fits(candidate: Box, nodes: Box[], placed: Box[]): boolean {
	for (const node of nodes) if (overlaps(candidate, node, MARGIN)) return false;
	for (const other of placed) if (overlaps(candidate, other, MARGIN)) return false;
	return true;
}

/**
 * Candidates in the order they are tried: the two sides of the edge, each tried
 * a step further out. The step is half the label plus the line gap, so the first
 * step already clears the line, and a pair of opposite edges splits one either
 * side of it. The smallest move that clears the boxes wins, which keeps the
 * label on the line it belongs to and centred on the gap between its two nodes.
 */
function candidates(base: Point, nx: number, ny: number, height: number): Point[] {
	const out: Point[] = [];
	const step = height / 2 + LINE_GAP;
	for (const k of [1, 2, 3, 4]) {
		out.push({ x: base.x + nx * step * k, y: base.y + ny * step * k });
		out.push({ x: base.x - nx * step * k, y: base.y - ny * step * k });
	}
	return out;
}

/**
 * Pick an anchor for every edge label so it clears the node boxes and the other
 * labels. Edges are placed in the order given, so the result is stable.
 */
export function placeEdgeLabels(nodes: Box[], edges: LabelEdge[]): Record<string, Point> {
	const placed: Box[] = [];
	const result: Record<string, Point> = {};

	for (const edge of edges) {
		const base = {
			x: (edge.source.x + edge.target.x) / 2,
			y: (edge.source.y + edge.target.y) / 2,
		};
		const dx = edge.target.x - edge.source.x;
		const dy = edge.target.y - edge.source.y;
		const len = Math.hypot(dx, dy) || 1;
		const ux = dx / len;
		const uy = dy / len;
		// The normal, so a label steps off the line rather than along it.
		const nx = -uy;
		const ny = ux;

		let chosen = base;
		const wanted = [...candidates(base, nx, ny, edge.height), base];
		for (const point of wanted) {
			if (fits(boxAt(point, edge.width, edge.height), nodes, placed)) {
				chosen = point;
				break;
			}
		}

		result[edge.id] = chosen;
		placed.push(boxAt(chosen, edge.width, edge.height));
	}

	return result;
}
