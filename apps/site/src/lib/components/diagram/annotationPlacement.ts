/**
 * Where an annotation node goes on the design map. An annotation is free text
 * beside a store (the data model it describes), and it is held out of the layout
 * engine. It must still clear every node: a fixed offset beside the store lands
 * on a node in the next band, so this picks the first side that is clear of the
 * whole graph, and falls past the right edge when no side clears.
 *
 * Pure and deterministic: given the store box, the annotation's own size, and
 * every node box, it returns the annotation's top-left corner in flow
 * coordinates, the same space the nodes are laid out in.
 */
import type { Box } from './labelPlacement';

/** A gap between the annotation and the node it sits beside. */
const GAP = 44;
/** How far an annotation stays clear of a node it does not overlap. */
const CLEAR = 8;

/** Whether the candidate, kept CLEAR away from every node, touches none of them. */
export function annotationClears(
	cand: { x: number; y: number },
	own: { w: number; h: number },
	nodes: Box[],
	clear = CLEAR,
): boolean {
	for (const b of nodes) {
		const hit =
			cand.x - clear < b.x + b.w + clear &&
			cand.x + own.w + clear > b.x - clear &&
			cand.y - clear < b.y + b.h + clear &&
			cand.y + own.h + clear > b.y - clear;
		if (hit) return false;
	}
	return true;
}

/**
 * Place one annotation beside the store it describes, on the first side that is
 * clear of every node: to the right, below, above, then to the left. If no side
 * clears, it goes past the right edge of the whole graph at the store's height,
 * which is clear of every node by construction.
 */
export function placeAnnotation(
	store: Box,
	own: { w: number; h: number },
	nodes: Box[],
	gap = GAP,
	clear = CLEAR,
): { x: number; y: number } {
	const centreY = store.y + (store.h - own.h) / 2;
	const candidates = [
		{ x: store.x + store.w + gap, y: centreY },
		{ x: store.x + (store.w - own.w) / 2, y: store.y + store.h + gap },
		{ x: store.x + (store.w - own.w) / 2, y: store.y - gap - own.h },
		{ x: store.x - gap - own.w, y: centreY },
	];
	for (const cand of candidates) if (annotationClears(cand, own, nodes, clear)) return cand;
	const right = nodes.reduce((m, b) => Math.max(m, b.x + b.w), store.x + store.w);
	return { x: right + gap, y: centreY };
}
