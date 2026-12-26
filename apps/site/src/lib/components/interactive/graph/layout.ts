/**
 * The layout behind the graph canvas: a pure function from a vertex list to
 * positions on a circle. It is separated out and tested on its own, the way the
 * tree layout is, because a stable, evenly spaced arrangement is what makes a
 * small graph readable and what keeps a vertex from jumping when an edge
 * changes. The first vertex sits at the top and the rest follow clockwise.
 */

export interface Positioned {
	id: string;
	x: number;
	y: number;
}

export interface GraphLayout {
	positions: Positioned[];
	/** The width and height of the bounding box, in the layout's own units. */
	width: number;
	height: number;
}

const RADIUS = 190;
const PAD = 60;

/**
 * Lay the vertices out on a circle. One vertex sits at the centre; two sit at
 * the top and the bottom; three or more are spread evenly around the ring,
 * starting at the top and going clockwise.
 */
export function layout(vertices: string[]): GraphLayout {
	const n = vertices.length;
	const size = RADIUS * 2 + PAD * 2;
	if (n === 0) return { positions: [], width: size, height: size };

	const cx = size / 2;
	const cy = size / 2;
	if (n === 1) {
		return { positions: [{ id: vertices[0]!, x: cx, y: cy }], width: size, height: size };
	}

	const positions = vertices.map((id, i) => {
		// Start at the top (angle -90 degrees) and step clockwise.
		const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
		return {
			id,
			x: cx + RADIUS * Math.cos(angle),
			y: cy + RADIUS * Math.sin(angle),
		};
	});
	return { positions, width: size, height: size };
}
