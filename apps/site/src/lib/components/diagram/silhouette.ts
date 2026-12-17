/**
 * The role silhouettes for the design map. Each one is the outline of a node's
 * shape at a given pixel size, drawn as an inline SVG behind the node's content,
 * so a store reads as a cylinder and a queue as a slanted block at any zoom. The
 * geometry is pure, kept out of the component so it is cheap to check.
 *
 * A service is a rounded rectangle, a client a pill (a rounded rectangle whose
 * radius is half its height), a store and a cache a data cylinder with a visible
 * top ellipse and a curved floor, a queue a slanted block, and an external or an
 * annotation a dashed rounded rectangle.
 */
import type { NodeRole } from '@m2m/curriculum';

/** The role shapes, plus the annotation, which carries no role of its own. */
export type ShapeKey = NodeRole | 'annotation';

export interface Silhouette {
	/** The filled outline path. */
	outline: string;
	/**
	 * The rim of a cylinder's top, drawn over the body so the mouth is visible.
	 * Absent on every other shape.
	 */
	rim?: string;
}

/** Half the stroke, so the outline never sits on the node's own edge. */
const INSET = 1;
/** The corner radius of a service, an external and an annotation. */
const CORNER = 10;

function roundRect(w: number, h: number, r: number): string {
	const x0 = INSET;
	const y0 = INSET;
	const x1 = Math.max(x0, w - INSET);
	const y1 = Math.max(y0, h - INSET);
	const rr = Math.max(0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
	return [
		`M ${x0 + rr} ${y0}`,
		`H ${x1 - rr}`,
		`A ${rr} ${rr} 0 0 1 ${x1} ${y0 + rr}`,
		`V ${y1 - rr}`,
		`A ${rr} ${rr} 0 0 1 ${x1 - rr} ${y1}`,
		`H ${x0 + rr}`,
		`A ${rr} ${rr} 0 0 1 ${x0} ${y1 - rr}`,
		`V ${y0 + rr}`,
		`A ${rr} ${rr} 0 0 1 ${x0 + rr} ${y0}`,
		'Z',
	].join(' ');
}

/**
 * A cylinder: an ellipse at the top, straight walls down each side, and a floor
 * that curves down to match. The body outline closes over the back of the top
 * ellipse; the rim is the front of that ellipse, drawn as its own arc over the
 * fill so the mouth of the cylinder reads even when the body is short.
 */
function cylinder(w: number, h: number): Silhouette {
	const x0 = INSET;
	const x1 = Math.max(x0, w - INSET);
	const rx = (x1 - x0) / 2;
	// A shallow cap, never more than a quarter of the body, so a short node still
	// has room for its text between the lid and the floor.
	const ry = Math.max(4, Math.min(9, h * 0.16, (h - 2 * INSET) / 4));
	const top = INSET + ry;
	const bot = Math.max(top, h - INSET - ry);
	const outline = [
		`M ${x0} ${top}`,
		`A ${rx} ${ry} 0 0 1 ${x1} ${top}`,
		`L ${x1} ${bot}`,
		`A ${rx} ${ry} 0 0 1 ${x0} ${bot}`,
		'Z',
	].join(' ');
	// The front half of the top ellipse, the lip of the cylinder.
	const rim = [`M ${x0} ${top}`, `A ${rx} ${ry} 0 0 0 ${x1} ${top}`].join(' ');
	return { outline, rim };
}

/**
 * The outline for one node role. Width and height are the node's measured box in
 * pixels; a zero or tiny box still returns a valid path rather than a broken one.
 */
export function silhouette(role: ShapeKey, w: number, h: number): Silhouette {
	const width = Math.max(INSET * 2, w || 0);
	const height = Math.max(INSET * 2, h || 0);
	switch (role) {
		case 'client':
			// A pill: the corner radius is half the height, which makes a capsule.
			return { outline: roundRect(width, height, height / 2) };
		case 'store':
		case 'cache':
			return cylinder(width, height);
		case 'queue': {
			const slant = Math.min(14, width * 0.12);
			const y0 = INSET;
			const y1 = Math.max(y0, height - INSET);
			const outline = [
				`M ${INSET + slant} ${y0}`,
				`L ${width - INSET} ${y0}`,
				`L ${width - INSET - slant} ${y1}`,
				`L ${INSET} ${y1}`,
				'Z',
			].join(' ');
			return { outline };
		}
		default:
			// A service, an external and an annotation all sit in a rounded rectangle.
			return { outline: roundRect(width, height, CORNER) };
	}
}
