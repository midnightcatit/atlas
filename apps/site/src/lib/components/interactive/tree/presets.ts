/**
 * The four trees the builder ships with, as data. Each is a spec, a state to
 * start from, and a short script of operations Play mode walks. They are the four
 * the module on data structures teaches: a plain binary search tree, an AVL tree
 * with its rotations, a red-black tree, and a B-tree with its split and merge.
 * The figure wrappers hand one of these to the builder.
 */
import type { Operation, TreeSpec, TreeState } from './verdict';

export interface TreePreset {
	id: string;
	title: string;
	lede: string;
	caption: string;
	spec: TreeSpec;
	initial: TreeState;
	/** The canonical operations Play mode steps through, in order. */
	play: Operation[];
}

/** A plain binary search tree: the base shape, with no rebalancing at all. */
export const BST_PRESET: TreePreset = {
	id: 'bst',
	title: 'A binary search tree',
	lede: 'Smaller keys go left and larger keys go right, so a lookup halves the space each step and costs the height. Watch a middle insert, a tail insert, a delete of a node with two children, and a lookup.',
	spec: { kind: 'bst' },
	initial: {
		kind: 'bst',
		root: {
			id: 'n1',
			value: 50,
			color: 'black',
			left: {
				id: 'n2',
				value: 30,
				color: 'black',
				left: { id: 'n4', value: 20, color: 'black', left: null, right: null },
				right: { id: 'n5', value: 40, color: 'black', left: null, right: null },
			},
			right: {
				id: 'n3',
				value: 70,
				color: 'black',
				left: { id: 'n6', value: 60, color: 'black', left: null, right: null },
				right: { id: 'n7', value: 80, color: 'black', left: null, right: null },
			},
		},
	},
	play: [
		{ kind: 'insert', value: 45 },
		{ kind: 'insert', value: 90 },
		{ kind: 'delete', value: 30 },
		{ kind: 'lookup', value: 60 },
	],
	caption:
		'A binary search tree keeps every left subtree smaller and every right subtree larger, so a lookup halves the space at each step and costs the height. Insert the keys in sorted order and the tree becomes a chain, and the same lookup walks every node instead of a few. The height is the whole story, which is why the balanced trees below exist.',
};

/** An AVL tree: the balance rule and the rotations that keep it. */
export const AVL_PRESET: TreePreset = {
	id: 'avl',
	title: 'An AVL tree',
	lede: 'Every node keeps the height of its two subtrees within one. Insert a key that tips the tree and watch the rotations: the middle key rises and the tall side drops, and the balance factor comes back within one.',
	spec: { kind: 'avl', rebalance: true },
	initial: {
		kind: 'avl',
		root: {
			id: 'n1',
			value: 50,
			color: 'black',
			left: {
				id: 'n2',
				value: 30,
				color: 'black',
				left: { id: 'n4', value: 10, color: 'black', left: null, right: null },
				right: null,
			},
			right: { id: 'n3', value: 70, color: 'black', left: null, right: null },
		},
	},
	play: [
		{ kind: 'insert', value: 5 },
		{ kind: 'insert', value: 65 },
		{ kind: 'delete', value: 70 },
	],
	caption:
		'An AVL tree keeps the height of every node\u2019s two subtrees within one. Insert 5 into this tree and two nodes become left-heavy, so a rotation at each restores the rule: the middle key rises and the tall side drops. The balance factor is the difference of the two subtree heights, and the invariant holds only while it stays within one. Turn rebalancing off in Build mode and the same insert leaves the tree unbalanced, which the invariant panel reports.',
};

/** A red-black tree: the colour rules and the cheaper rebalancing. */
export const RED_BLACK_PRESET: TreePreset = {
	id: 'red-black',
	title: 'A red-black tree',
	lede: 'A new node starts red, and a red under a red is fixed by a recolour or a rotation, whichever the uncle allows. Watch the fix climb the tree, then a delete that restores the black height.',
	spec: { kind: 'red-black', rebalance: true },
	initial: {
		kind: 'red-black',
		root: {
			id: 'n1',
			value: 20,
			color: 'black',
			left: { id: 'n2', value: 10, color: 'black', left: null, right: null },
			right: { id: 'n3', value: 30, color: 'black', left: null, right: null },
		},
	},
	play: [
		{ kind: 'insert', value: 25 },
		{ kind: 'insert', value: 27 },
		{ kind: 'insert', value: 5 },
		{ kind: 'delete', value: 30 },
	],
	caption:
		'A red-black tree trades a looser balance for cheaper updates. A new node starts red, and a red under a red is fixed by recolouring, when the uncle is red, or by a rotation, when it is black. The rules are short: the root is black, no red sits under a red, and every path to a leaf crosses the same number of black nodes. That last rule is the black height, and it is what keeps the tree within a factor of two of balanced.',
};

/** A B-tree of order 3, so a node holds up to two keys and splits at three. */
export const BTREE_PRESET: TreePreset = {
	id: 'btree',
	title: 'A B-tree',
	lede: 'Each node holds several sorted keys and one more child than keys, so the tree stays shallow. Watch a leaf fill and split, its median rising to the parent, then a delete that merges two nodes when a neighbour cannot lend a key.',
	spec: { kind: 'btree', order: 3, split: true },
	initial: {
		kind: 'btree',
		root: {
			id: 'n1',
			keys: [20],
			children: [
				{ id: 'n2', keys: [10], children: [] },
				{ id: 'n3', keys: [30], children: [] },
			],
		},
	},
	play: [
		{ kind: 'insert', value: 40 },
		{ kind: 'insert', value: 50 },
		{ kind: 'delete', value: 10 },
		{ kind: 'lookup', value: 30 },
	],
	caption:
		'A B-tree packs many keys into one node so the tree stays shallow, which is what a database wants because one node is one page read. A full node splits and its median rises to the parent; a node that runs too short borrows a key from a sibling, or merges with one when neither can spare a key. The keys inside a node stay sorted, every node holds between one and two keys, and every leaf sits at the same depth.',
};

export const TREE_PRESETS: Record<string, TreePreset> = {
	bst: BST_PRESET,
	avl: AVL_PRESET,
	'red-black': RED_BLACK_PRESET,
	btree: BTREE_PRESET,
};
