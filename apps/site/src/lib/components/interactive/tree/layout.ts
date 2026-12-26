/**
 * The layout behind the tree renderer: a pure function from a tree to node
 * positions. It is separated out and tested on its own, the way the waveform
 * geometry is, because the left-to-right order of a search tree is the whole
 * point. A binary tree is laid out by its in-order rank, so a smaller key is
 * always drawn left of a larger one. A B-tree is laid out bottom-up, so a node
 * sits centred over the children it points to and the leaves read left to right.
 */
import { height, type BTreeNode, type BinaryNode, type Color, type TreeState } from './verdict';

export interface LaidNode {
	id: string;
	/** The horizontal slot, in node-widths. The renderer scales it to pixels. */
	x: number;
	/** The depth, in levels from the root. */
	y: number;
	/** The text on the node: a value, or the keys of a B-tree node. */
	label: string;
	color: Color;
	/** The AVL balance factor, height(left) minus height(right). */
	balance: number;
	/** A B-tree node's keys, kept for the renderer's key cells. */
	keys?: number[];
	/** Whether a B-tree node is a leaf. */
	leaf?: boolean;
}

export interface LaidEdge {
	from: string;
	to: string;
}

export interface Layout {
	nodes: LaidNode[];
	edges: LaidEdge[];
	/** The number of horizontal slots, at least one. */
	columns: number;
	/** The number of levels, at least one. */
	levels: number;
}

function binaryLayout(root: BinaryNode | null): Layout {
	const nodes: LaidNode[] = [];
	const edges: LaidEdge[] = [];
	let index = 0;
	let maxDepth = 0;

	const visit = (node: BinaryNode | null, depth: number): void => {
		if (!node) return;
		visit(node.left, depth + 1);
		nodes.push({
			id: node.id,
			x: index,
			y: depth,
			label: String(node.value),
			color: node.color,
			balance: height(node.left) - height(node.right),
		});
		index += 1;
		maxDepth = Math.max(maxDepth, depth);
		visit(node.right, depth + 1);
		if (node.left) edges.push({ from: node.id, to: node.left.id });
		if (node.right) edges.push({ from: node.id, to: node.right.id });
	};
	visit(root, 0);

	return { nodes, edges, columns: Math.max(1, index), levels: maxDepth + 1 };
}

function btreeLayout(root: BTreeNode | null): Layout {
	const nodes: LaidNode[] = [];
	const edges: LaidEdge[] = [];
	let leaf = 0;
	let maxDepth = 0;

	const visit = (node: BTreeNode, depth: number): number => {
		let x: number;
		if (node.children.length === 0) {
			x = leaf;
			leaf += 1;
		} else {
			const xs = node.children.map((c) => visit(c, depth + 1));
			x = (xs[0]! + xs[xs.length - 1]!) / 2;
		}
		nodes.push({
			id: node.id,
			x,
			y: depth,
			label: node.keys.join(' '),
			color: 'black',
			balance: 0,
			keys: [...node.keys],
			leaf: node.children.length === 0,
		});
		for (const c of node.children) edges.push({ from: node.id, to: c.id });
		maxDepth = Math.max(maxDepth, depth);
		return x;
	};
	if (root) visit(root, 0);

	return { nodes, edges, columns: Math.max(1, leaf), levels: maxDepth + 1 };
}

/** The layout for a tree state, chosen by its kind. */
export function layout(state: TreeState): Layout {
	if (state.kind === 'btree') return btreeLayout(state.root);
	return binaryLayout(state.root);
}
