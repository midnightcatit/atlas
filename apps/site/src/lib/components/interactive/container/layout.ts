/**
 * The geometry of the heap tree, kept pure so it can be tested on its own. A heap
 * stored in an array is drawn as a binary tree: index 0 is the root, and index i
 * has children 2i+1 and 2i+2. This places each index at its level and column, so
 * the renderer only has to scale the result to pixels.
 */
import { parentIndex } from './verdict';

export interface HeapNode {
	index: number;
	/** The depth, 0 at the root. */
	level: number;
	/** The centre of the node's column, in [0, 1]. */
	x: number;
	/** The level as a number, for the renderer to scale. */
	y: number;
}

export interface HeapEdge {
	from: number;
	to: number;
}

/** The level of index `i`: 0 for the root, 1 for its children, and so on. */
export function heapLevel(i: number): number {
	return Math.floor(Math.log2(i + 1));
}

/**
 * Place every index in a heap of `n` values. A level holds 2^level nodes spread
 * evenly across the width, so the root sits centred and each child sits under the
 * midpoint of its parent's half.
 */
export function heapLayout(n: number): HeapNode[] {
	const nodes: HeapNode[] = [];
	for (let i = 0; i < n; i++) {
		const level = heapLevel(i);
		const first = 2 ** level - 1;
		const count = 2 ** level;
		const position = i - first;
		nodes.push({ index: i, level, x: (position + 0.5) / count, y: level });
	}
	return nodes;
}

/** The parent-to-child edges of a heap of `n` values, for drawing. */
export function heapEdges(n: number): HeapEdge[] {
	const edges: HeapEdge[] = [];
	for (let i = 1; i < n; i++) {
		edges.push({ from: parentIndex(i), to: i });
	}
	return edges;
}
