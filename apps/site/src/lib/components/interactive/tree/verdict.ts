/**
 * The verdict core for the tree builders. Given a tree spec, the current state,
 * and an operation the reader is trying, it answers whether the operation is
 * possible, why, and what it costs, and it also reports whether the tree's own
 * invariant (the thing that makes it the tree it claims to be) still holds. It is
 * pure and knows nothing about the canvas, so the reasoning can be tested on its
 * own, the way the boolean minimiser and the waveform geometry are.
 *
 * Four trees share the file because they share one shape: keys ordered so a
 * lookup halves the space. A plain binary search tree is the base. An AVL tree
 * adds a balance rule and rotations. A red-black tree adds a colour rule and a
 * looser balance. A B-tree puts many keys in a node so the height stays tiny.
 * Each operation returns the frames of its own animation, so Play mode and the
 * verdict read the same reasoning.
 *
 * The animations are built from the root each time a structure changes. A tree
 * edit touches a parent link, so a snapshot taken mid-recursion would show a
 * half-reattached tree; instead the fix is applied by finding the offending node
 * from the root and reattaching it there, which keeps every frame a whole,
 * drawable tree.
 */

export type Color = 'red' | 'black';
export type BinaryKind = 'bst' | 'avl' | 'red-black';
export type TreeKind = BinaryKind | 'btree';

export interface BstSpec {
	kind: 'bst';
}

/** AVL. `rebalance` off is the teaching switch: inserts stop rotating and the balance rule can break. */
export interface AvlSpec {
	kind: 'avl';
	rebalance: boolean;
}

/** Red-black. `rebalance` off inserts a plain red node so the colour rules can break. */
export interface RedBlackSpec {
	kind: 'red-black';
	rebalance: boolean;
}

/** A B-tree. `order` is the maximum number of children; `split` off lets a node overfill. */
export interface BTreeSpec {
	kind: 'btree';
	order: number;
	split: boolean;
}

export type BinarySpec = BstSpec | AvlSpec | RedBlackSpec;
export type TreeSpec = BinarySpec | BTreeSpec;

/** A binary node. `color` is only read by the red-black rules. */
export interface BinaryNode {
	id: string;
	value: number;
	color: Color;
	left: BinaryNode | null;
	right: BinaryNode | null;
}

/** A B-tree node: sorted keys, and one more child than keys when it is internal. */
export interface BTreeNode {
	id: string;
	keys: number[];
	children: BTreeNode[];
}

export interface BinaryState {
	kind: BinaryKind;
	root: BinaryNode | null;
}

export interface BTreeState {
	kind: 'btree';
	root: BTreeNode | null;
}

export type TreeState = BinaryState | BTreeState;

export type OperationKind = 'insert' | 'delete' | 'lookup' | 'rotate' | 'split';

export interface Operation {
	kind: OperationKind;
	value?: number;
}

export interface Invariant {
	holds: boolean;
	why: string;
}

export interface TreeVerdict {
	valid: boolean;
	why: string;
	cost: string;
	invariant: Invariant;
}

/** One frame of an operation: the tree to draw and the nodes to light up. */
export interface TreeStep {
	title: string;
	detail: string;
	state: TreeState;
	focus: string[];
}

export interface RunResult {
	state: TreeState;
	steps: TreeStep[];
}

const NOT_POSSIBLE = 'not possible';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function step(title: string, detail: string, state: TreeState, focus: string[]): TreeStep {
	return { title, detail, state, focus };
}

export function cloneBinary(node: BinaryNode | null): BinaryNode | null {
	if (!node) return null;
	return { id: node.id, value: node.value, color: node.color, left: cloneBinary(node.left), right: cloneBinary(node.right) };
}

export function cloneBTree(node: BTreeNode | null): BTreeNode | null {
	if (!node) return null;
	return { id: node.id, keys: [...node.keys], children: node.children.map((c) => cloneBTree(c)!) };
}

export function cloneState(state: TreeState): TreeState {
	if (state.kind === 'btree') return { kind: 'btree', root: cloneBTree(state.root) };
	return { kind: state.kind, root: cloneBinary(state.root) };
}

/** Height in edges: an empty tree is -1 and a leaf is 0. */
export function height(node: BinaryNode | null): number {
	if (!node) return -1;
	return 1 + Math.max(height(node.left), height(node.right));
}

export function size(node: BinaryNode | null): number {
	if (!node) return 0;
	return 1 + size(node.left) + size(node.right);
}

function collectIds(node: BinaryNode | BTreeNode | null, ids: Set<string>): void {
	if (!node) return;
	ids.add(node.id);
	if ('value' in node) {
		collectIds(node.left, ids);
		collectIds(node.right, ids);
	} else {
		for (const c of node.children) collectIds(c, ids);
	}
}

/** A generator of fresh node ids that no node in the tree already uses. */
export function idGen(root: BinaryNode | BTreeNode | null): () => string {
	const ids = new Set<string>();
	collectIds(root, ids);
	let k = 1;
	return () => {
		while (ids.has(`n${k}`)) k += 1;
		const id = `n${k}`;
		ids.add(id);
		return id;
	};
}

function inOrder(node: BinaryNode | null, out: number[], seen: Set<string>): boolean {
	if (!node) return true;
	if (seen.has(node.id)) return false;
	seen.add(node.id);
	if (!inOrder(node.left, out, seen)) return false;
	out.push(node.value);
	return inOrder(node.right, out, seen);
}

export function inOrderValues(root: BinaryNode | null): number[] {
	const out: number[] = [];
	inOrder(root, out, new Set());
	return out;
}

/** The number of comparisons a lookup of `value` makes, or where it would land. */
export function searchDepth(root: BinaryNode | null, value: number): number {
	let depth = 0;
	let cur = root;
	while (cur) {
		depth += 1;
		if (value === cur.value) break;
		cur = value < cur.value ? cur.left : cur.right;
	}
	return depth;
}

export function containsValue(root: BinaryNode | null, value: number): boolean {
	let cur = root;
	while (cur) {
		if (value === cur.value) return true;
		cur = value < cur.value ? cur.left : cur.right;
	}
	return false;
}

function btreeContains(node: BTreeNode | null, value: number): boolean {
	let cur = node;
	while (cur) {
		if (cur.keys.includes(value)) return true;
		if (cur.children.length === 0) return false;
		let i = 0;
		while (i < cur.keys.length && value > cur.keys[i]!) i += 1;
		cur = cur.children[i]!;
	}
	return false;
}

export function btreeMaxKeys(spec: BTreeSpec): number {
	return spec.order - 1;
}

export function btreeMinKeys(spec: BTreeSpec): number {
	return Math.ceil(spec.order / 2) - 1;
}

function asymptotic(heightValue: number, n: number): string {
	if (n <= 1) return 'O(1)';
	const logn = Math.ceil(Math.log2(n + 1));
	return heightValue <= 2 * logn ? 'O(log n)' : 'O(n)';
}

// ---------------------------------------------------------------------------
// Invariants: what makes each tree the tree it claims to be
// ---------------------------------------------------------------------------

/** BST order: an in-order walk is strictly increasing. */
function bstOrderCheck(root: BinaryNode | null): Invariant {
	const values = inOrderValues(root);
	for (let i = 1; i < values.length; i += 1) {
		if (values[i]! <= values[i - 1]!) {
			return { holds: false, why: `The in-order walk runs ${values.join(', ')}, which is not increasing, so the search order is broken.` };
		}
	}
	return { holds: true, why: 'Every left subtree holds smaller keys and every right subtree larger, so the search order holds.' };
}

function firstImbalance(node: BinaryNode | null): BinaryNode | null {
	if (!node) return null;
	const left = firstImbalance(node.left);
	if (left) return left;
	const bf = height(node.left) - height(node.right);
	if (Math.abs(bf) > 1) return node;
	return firstImbalance(node.right);
}

function avlCheck(root: BinaryNode | null): Invariant {
	const order = bstOrderCheck(root);
	if (!order.holds) return order;
	const bad = firstImbalance(root);
	if (bad) {
		const bf = height(bad.left) - height(bad.right);
		return { holds: false, why: `The balance factor at ${bad.value} is ${bf > 0 ? '+' : ''}${bf}, outside the one an AVL tree allows, so a lookup can cost more than the height promise.` };
	}
	return { holds: true, why: 'Every node\u2019s two subtrees differ in height by at most one, so the height stays within log n.' };
}

interface RbReport {
	holds: boolean;
	why: string;
}

function rbRulesCheck(root: BinaryNode | null): RbReport {
	if (!root) return { holds: true, why: 'An empty tree satisfies the red-black rules.' };
	if (root.color !== 'black') {
		return { holds: false, why: `The root ${root.value} is red; the root must be black.` };
	}
	// No red node may have a red child.
	let redRed: string | null = null;
	const scanReds = (node: BinaryNode | null): void => {
		if (!node || redRed) return;
		if (node.color === 'red' && ((node.left && node.left.color === 'red') || (node.right && node.right.color === 'red'))) {
			redRed = `${node.value}`;
		}
		scanReds(node.left);
		scanReds(node.right);
	};
	scanReds(root);
	if (redRed) {
		return { holds: false, why: `The red node ${redRed} has a red child, and two reds in a row are not allowed.` };
	}
	// Every path to a null leaf must cross the same number of black nodes.
	let blackMismatch: string | null = null;
	const blackHeight = (node: BinaryNode | null): number => {
		if (!node) return 0;
		const l = blackHeight(node.left);
		const r = blackHeight(node.right);
		if (l !== r && !blackMismatch) blackMismatch = `${node.value}`;
		return (node.color === 'black' ? 1 : 0) + Math.max(l, r);
	};
	blackHeight(root);
	if (blackMismatch) {
		return { holds: false, why: `The black height differs below ${blackMismatch}, so two paths to a leaf cross a different number of black nodes.` };
	}
	return { holds: true, why: 'The root is black, no red node has a red child, and every path to a leaf crosses the same number of black nodes.' };
}

function redBlackCheck(root: BinaryNode | null): Invariant {
	const order = bstOrderCheck(root);
	if (!order.holds) return order;
	const rules = rbRulesCheck(root);
	return { holds: rules.holds, why: rules.why };
}

interface BTreeCheck {
	holds: boolean;
	why: string;
}

function btreeCheck(root: BTreeNode | null, spec: BTreeSpec): BTreeCheck {
	if (!root) return { holds: true, why: 'An empty tree satisfies the B-tree rules.' };
	const maxKeys = btreeMaxKeys(spec);
	const minKeys = btreeMinKeys(spec);
	const leafDepths = new Set<number>();
	let finding: string | null = null;

	const visit = (node: BTreeNode, depth: number, isRoot: boolean, low: number, high: number): void => {
		if (finding) return;
		// Keys sorted and inside the bounds the parent set.
		for (let i = 0; i < node.keys.length; i += 1) {
			const k = node.keys[i]!;
			if (i > 0 && k <= node.keys[i - 1]!) {
				finding = `The keys [${node.keys.join(' ')}] are not in order.`;
				return;
			}
			if (k <= low || k >= high) {
				finding = `The key ${k} is outside the range its parent allows, so the node order is broken.`;
				return;
			}
		}
		if (node.keys.length > maxKeys) {
			finding = `A node holds ${node.keys.length} keys, more than the ${maxKeys} it may hold.`;
			return;
		}
		if (!isRoot && node.keys.length < minKeys) {
			finding = `A node holds ${node.keys.length} keys, fewer than the ${minKeys} it must hold.`;
			return;
		}
		if (node.children.length === 0) {
			leafDepths.add(depth);
			return;
		}
		if (node.children.length !== node.keys.length + 1) {
			finding = `A node with ${node.keys.length} keys has ${node.children.length} children, but it must have one more child than keys.`;
			return;
		}
		for (let i = 0; i < node.children.length; i += 1) {
			const childLow = i === 0 ? low : node.keys[i - 1]!;
			const childHigh = i === node.keys.length ? high : node.keys[i]!;
			visit(node.children[i]!, depth + 1, false, childLow, childHigh);
		}
	};

	visit(root, 0, true, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY);
	if (finding) return { holds: false, why: finding };
	if (leafDepths.size > 1) {
		return { holds: false, why: 'The leaves sit at different depths, so the tree is not balanced.' };
	}
	return { holds: true, why: `Every node holds between ${minKeys} and ${maxKeys} keys (the root fewer is fine), the keys are sorted, and every leaf is at the same depth.` };
}

export function invariant(spec: TreeSpec, state: TreeState): Invariant {
	if (state.kind === 'btree') {
		const r = btreeCheck(state.root, spec.kind === 'btree' ? spec : { kind: 'btree', order: 3, split: true });
		return { holds: r.holds, why: r.why };
	}
	if (state.kind === 'avl') return avlCheck(state.root);
	if (state.kind === 'red-black') return redBlackCheck(state.root);
	return bstOrderCheck(state.root);
}

// ---------------------------------------------------------------------------
// Binary tree algorithms
// ---------------------------------------------------------------------------

function makeBinary(id: string, value: number, color: Color): BinaryNode {
	return { id, value, color, left: null, right: null };
}

function bstInsertSteps(kind: BinaryKind, root0: BinaryNode | null, value: number, color: Color): RunResult {
	const root = cloneBinary(root0);
	const steps: TreeStep[] = [];
	const gen = idGen(root0);
	const snap = (): TreeState => ({ kind, root: cloneBinary(root) });

	if (!root) {
		const node = makeBinary(gen(), value, color);
		steps.push(step(`Insert ${value}`, 'The tree is empty, so the value becomes the root.', { kind, root: node }, [node.id]));
		return { state: { kind, root: node }, steps };
	}

	let cur = root;
	while (true) {
		if (value === cur.value) {
			steps.push(step(`${value} is already here`, `The search stops at ${cur.value}, so nothing is added.`, snap(), [cur.id]));
			return { state: { kind, root }, steps };
		}
		if (value < cur.value) {
			steps.push(step(`Compare ${value} with ${cur.value}`, `${value} is smaller, so the search goes left.`, snap(), [cur.id]));
			if (cur.left) {
				cur = cur.left;
				continue;
			}
			const node = makeBinary(gen(), value, color);
			cur.left = node;
			steps.push(step(`Insert ${value}`, `${value} becomes the left child of ${cur.value}.`, snap(), [node.id]));
			return { state: { kind, root }, steps };
		}
		steps.push(step(`Compare ${value} with ${cur.value}`, `${value} is larger, so the search goes right.`, snap(), [cur.id]));
		if (cur.right) {
			cur = cur.right;
			continue;
		}
		const node = makeBinary(gen(), value, color);
		cur.right = node;
		steps.push(step(`Insert ${value}`, `${value} becomes the right child of ${cur.value}.`, snap(), [node.id]));
		return { state: { kind, root }, steps };
	}
}

function bstDeleteSteps(kind: BinaryKind, root0: BinaryNode | null, value: number): RunResult {
	const root = cloneBinary(root0);
	const steps: TreeStep[] = [];
	const snap = (): TreeState => ({ kind, root: cloneBinary(root) });

	// Find the node and the link that points at it.
	let parent: BinaryNode | null = null;
	let side: 'left' | 'right' = 'left';
	let cur = root;
	while (cur) {
		if (value === cur.value) break;
		steps.push(step(`Compare ${value} with ${cur.value}`, value < cur.value ? `${value} is smaller, so the search goes left.` : `${value} is larger, so the search goes right.`, snap(), [cur.id]));
		parent = cur;
		if (value < cur.value) {
			side = 'left';
			cur = cur.left;
		} else {
			side = 'right';
			cur = cur.right;
		}
	}
	if (!cur) {
		steps.push(step(`${value} is not here`, `The search falls off the tree, so nothing is removed.`, snap(), []));
		return { state: { kind, root }, steps };
	}

	const relink = (child: BinaryNode | null): void => {
		if (!parent) {
			// Deleting the root: the child becomes the new root.
			return;
		}
		if (side === 'left') parent.left = child;
		else parent.right = child;
	};

	if (!cur.left && !cur.right) {
		steps.push(step(`Remove ${value}`, `${value} is a leaf, so it is unlinked.`, snap(), [cur.id]));
		if (!parent) return { state: { kind, root: null }, steps };
		relink(null);
		return { state: { kind, root }, steps };
	}
	if (!cur.left || !cur.right) {
		const child = cur.left ?? cur.right;
		steps.push(step(`Remove ${value}`, `${value} has one child, which takes its place.`, snap(), [cur.id]));
		if (!parent) return { state: { kind, root: child }, steps };
		relink(child);
		return { state: { kind, root }, steps };
	}
	// Two children: replace with the in-order successor, then remove the successor.
	let sp = cur;
	let s = cur.right;
	while (s.left) {
		sp = s;
		s = s.left;
	}
	steps.push(step(`Replace ${value} with its successor ${s.value}`, `${s.value} is the next key in order, so it moves up into the gap.`, snap(), [cur.id, s.id]));
	cur.value = s.value;
	if (sp === cur) sp.right = s.right;
	else sp.left = s.right;
	steps.push(step(`Remove ${s.value}`, `The successor is unlinked from where it sat.`, snap(), []));
	return { state: { kind, root }, steps };
}

function rotateLeft(node: BinaryNode): BinaryNode {
	const y = node.right!;
	node.right = y.left;
	y.left = node;
	return y;
}

function rotateRight(node: BinaryNode): BinaryNode {
	const y = node.left!;
	node.left = y.right;
	y.right = node;
	return y;
}

interface Unbalanced {
	node: BinaryNode;
	parent: BinaryNode | null;
	side: 'left' | 'right' | null;
}

function findDeepestUnbalanced(root: BinaryNode | null): Unbalanced | null {
	let best: Unbalanced | null = null;
	let bestDepth = -1;
	const visit = (node: BinaryNode | null, parent: BinaryNode | null, side: 'left' | 'right' | null, depth: number): void => {
		if (!node) return;
		const bf = height(node.left) - height(node.right);
		if (Math.abs(bf) > 1 && depth > bestDepth) {
			best = { node, parent, side };
			bestDepth = depth;
		}
		visit(node.left, node, 'left', depth + 1);
		visit(node.right, node, 'right', depth + 1);
	};
	visit(root, null, null, 0);
	return best;
}

/** Rotate the node once (a double rotation counts as one) and return the new root. */
function rotateAt(root: BinaryNode, found: Unbalanced): BinaryNode {
	const { node, parent, side } = found;
	const bf = height(node.left) - height(node.right);
	let newRoot: BinaryNode;
	if (bf > 1) {
		if (height(node.left!.left) >= height(node.left!.right)) {
			newRoot = rotateRight(node);
		} else {
			node.left = rotateLeft(node.left!);
			newRoot = rotateRight(node);
		}
	} else {
		if (height(node.right!.right) >= height(node.right!.left)) {
			newRoot = rotateLeft(node);
		} else {
			node.right = rotateRight(node.right!);
			newRoot = rotateLeft(node);
		}
	}
	if (!parent) return newRoot;
	if (side === 'left') parent.left = newRoot;
	else parent.right = newRoot;
	return root;
}

function avlFixSteps(root: BinaryNode, steps: TreeStep[], kind: BinaryKind): BinaryNode {
	let current = root;
	let guard = 0;
	while (guard < 1000) {
		guard += 1;
		const found = findDeepestUnbalanced(current);
		if (!found) break;
		const bf = height(found.node.left) - height(found.node.right);
		const value = found.node.value;
		current = rotateAt(current, found);
		steps.push(
			step(
				`Rotate at ${value}`,
				`The balance factor at ${value} is ${bf > 0 ? '+' : ''}${bf}, so a rotation lowers the tall side and restores the height rule.`,
				{ kind, root: cloneBinary(current) },
				[found.node.id],
			),
		);
	}
	return current;
}

function avlRotateSteps(spec: AvlSpec, state: BinaryState, steps0: TreeStep[]): RunResult | null {
	const root = cloneBinary(state.root);
	const found = findDeepestUnbalanced(root);
	if (!found) return null;
	const steps: TreeStep[] = steps0;
	const bf = height(found.node.left) - height(found.node.right);
	const value = found.node.value;
	const next = rotateAt(root!, found);
	steps.push(step(`Rotate at ${value}`, `The balance factor at ${value} is ${bf > 0 ? '+' : ''}${bf}, so one rotation restores the height rule.`, { kind: 'avl', root: cloneBinary(next) }, [found.node.id]));
	return { state: { kind: 'avl', root: next }, steps };
}

// ---------------------------------------------------------------------------
// Red-black tree: a flat working map with parent pointers, following CLRS
// ---------------------------------------------------------------------------

interface RBWork {
	value: number;
	color: Color;
	left: string;
	right: string;
	parent: string;
}

const NIL = 'nil';

function toWork(root: BinaryNode | null): { work: Record<string, RBWork>; rootId: string } {
	const work: Record<string, RBWork> = {};
	work[NIL] = { value: 0, color: 'black', left: NIL, right: NIL, parent: NIL };
	let rootId = NIL;
	const rec = (node: BinaryNode | null, parent: string): string => {
		if (!node) return NIL;
		work[node.id] = { value: node.value, color: node.color, left: NIL, right: NIL, parent };
		const l = rec(node.left, node.id);
		const r = rec(node.right, node.id);
		work[node.id]!.left = l;
		work[node.id]!.right = r;
		return node.id;
	};
	if (root) rootId = rec(root, NIL);
	return { work, rootId };
}

function fromWork(work: Record<string, RBWork>, id: string): BinaryNode | null {
	if (id === NIL) return null;
	const w = work[id]!;
	return { id, value: w.value, color: w.color, left: fromWork(work, w.left), right: fromWork(work, w.right) };
}

function rbRotateLeft(work: Record<string, RBWork>, rootId: string, x: string): string {
	const y = work[x]!.right;
	work[x]!.right = work[y]!.left;
	if (work[y]!.left !== NIL) work[work[y]!.left]!.parent = x;
	work[y]!.parent = work[x]!.parent;
	if (work[x]!.parent === NIL) rootId = y;
	else if (x === work[work[x]!.parent]!.left) work[work[x]!.parent]!.left = y;
	else work[work[x]!.parent]!.right = y;
	work[y]!.left = x;
	work[x]!.parent = y;
	return rootId;
}

function rbRotateRight(work: Record<string, RBWork>, rootId: string, x: string): string {
	const y = work[x]!.left;
	work[x]!.left = work[y]!.right;
	if (work[y]!.right !== NIL) work[work[y]!.right]!.parent = x;
	work[y]!.parent = work[x]!.parent;
	if (work[x]!.parent === NIL) rootId = y;
	else if (x === work[work[x]!.parent]!.right) work[work[x]!.parent]!.right = y;
	else work[work[x]!.parent]!.left = y;
	work[y]!.right = x;
	work[x]!.parent = y;
	return rootId;
}

function rbTransplant(work: Record<string, RBWork>, rootId: string, u: string, v: string): string {
	if (work[u]!.parent === NIL) rootId = v;
	else if (u === work[work[u]!.parent]!.left) work[work[u]!.parent]!.left = v;
	else work[work[u]!.parent]!.right = v;
	work[v]!.parent = work[u]!.parent;
	return rootId;
}

function rbMinimum(work: Record<string, RBWork>, id: string): string {
	let cur = id;
	while (work[cur]!.left !== NIL) cur = work[cur]!.left;
	return cur;
}

function rbInsertSteps(root0: BinaryNode | null, value: number): RunResult {
	const { work, rootId: r0 } = toWork(root0);
	let rootId = r0;
	const steps: TreeStep[] = [];
	const gen = idGen(root0);
	const snap = (): TreeState => ({ kind: 'red-black', root: fromWork(work, rootId) });

	// Walk down, checking for a duplicate.
	let cur = rootId;
	while (cur !== NIL) {
		const cw = work[cur]!;
		if (value === cw.value) {
			steps.push(step(`${value} is already here`, `The search stops at ${value}, so nothing is added.`, snap(), [cur]));
			return { state: { kind: 'red-black', root: fromWork(work, rootId) }, steps };
		}
		steps.push(step(`Compare ${value} with ${cw.value}`, value < cw.value ? `${value} is smaller, so the search goes left.` : `${value} is larger, so the search goes right.`, snap(), [cur]));
		cur = value < cw.value ? cw.left : cw.right;
	}

	let z = gen();
	work[z] = { value, color: 'red', left: NIL, right: NIL, parent: NIL };
	// Insert as a red leaf.
	if (rootId === NIL) {
		rootId = z;
	} else {
		let p = rootId;
		while (true) {
			const pw = work[p]!;
			if (value < pw.value) {
				if (pw.left === NIL) {
					pw.left = z;
					work[z]!.parent = p;
					break;
				}
				p = pw.left;
			} else {
				if (pw.right === NIL) {
					pw.right = z;
					work[z]!.parent = p;
					break;
				}
				p = pw.right;
			}
		}
	}
	steps.push(step(`Insert ${value} as a red leaf`, 'A new node starts red, so no path gains a black node yet.', snap(), [z]));

	// Fixup.
	while (work[work[z]!.parent]!.color === 'red') {
		const p = work[z]!.parent;
		const g = work[p]!.parent;
		if (p === work[g]!.left) {
			const u = work[g]!.right;
			if (work[u]!.color === 'red') {
				work[p]!.color = 'black';
				work[u]!.color = 'black';
				work[g]!.color = 'red';
				steps.push(step('Recolour', `${work[p]!.value} and ${work[u]!.value} turn black and ${work[g]!.value} turns red, pushing the fix two levels up.`, snap(), [p, u, g]));
				z = g;
			} else {
				if (z === work[p]!.right) {
					z = p;
					rootId = rbRotateLeft(work, rootId, z);
					steps.push(step(`Rotate left at ${work[z]!.value}`, 'The two reds are in a line the other way, so a rotation straightens them first.', snap(), [z]));
				}
				work[work[z]!.parent]!.color = 'black';
				work[work[work[z]!.parent]!.parent]!.color = 'red';
				const gg = work[work[z]!.parent]!.parent;
				rootId = rbRotateRight(work, rootId, gg);
				steps.push(step(`Rotate right at ${work[gg]!.value}`, 'A rotation lifts the middle red above the black, so no two reds sit in a row.', snap(), [gg]));
			}
		} else {
			const u = work[g]!.left;
			if (work[u]!.color === 'red') {
				work[p]!.color = 'black';
				work[u]!.color = 'black';
				work[g]!.color = 'red';
				steps.push(step('Recolour', `${work[p]!.value} and ${work[u]!.value} turn black and ${work[g]!.value} turns red, pushing the fix two levels up.`, snap(), [p, u, g]));
				z = g;
			} else {
				if (z === work[p]!.left) {
					z = p;
					rootId = rbRotateRight(work, rootId, z);
					steps.push(step(`Rotate right at ${work[z]!.value}`, 'The two reds are in a line the other way, so a rotation straightens them first.', snap(), [z]));
				}
				work[work[z]!.parent]!.color = 'black';
				work[work[work[z]!.parent]!.parent]!.color = 'red';
				const gg = work[work[z]!.parent]!.parent;
				rootId = rbRotateLeft(work, rootId, gg);
				steps.push(step(`Rotate left at ${work[gg]!.value}`, 'A rotation lifts the middle red above the black, so no two reds sit in a row.', snap(), [gg]));
			}
		}
	}
	if (rootId !== NIL) work[rootId]!.color = 'black';
	steps.push(step('The root is black', 'The root is forced black, which keeps the black height honest.', snap(), rootId === NIL ? [] : [rootId]));
	return { state: { kind: 'red-black', root: fromWork(work, rootId) }, steps };
}

function rbDeleteSteps(root0: BinaryNode | null, value: number): RunResult {
	const { work, rootId: r0 } = toWork(root0);
	let rootId = r0;
	const steps: TreeStep[] = [];
	const snap = (): TreeState => ({ kind: 'red-black', root: fromWork(work, rootId) });

	let z = rootId;
	while (z !== NIL && work[z]!.value !== value) {
		steps.push(step(`Compare ${value} with ${work[z]!.value}`, value < work[z]!.value ? `${value} is smaller, so the search goes left.` : `${value} is larger, so the search goes right.`, snap(), [z]));
		z = value < work[z]!.value ? work[z]!.left : work[z]!.right;
	}
	if (z === NIL) {
		steps.push(step(`${value} is not here`, 'The search falls off the tree, so nothing is removed.', snap(), []));
		return { state: { kind: 'red-black', root: fromWork(work, rootId) }, steps };
	}

	let y = z;
	let yColor = work[y]!.color;
	let x: string;
	if (work[z]!.left === NIL) {
		x = work[z]!.right;
		rootId = rbTransplant(work, rootId, z, work[z]!.right);
	} else if (work[z]!.right === NIL) {
		x = work[z]!.left;
		rootId = rbTransplant(work, rootId, z, work[z]!.left);
	} else {
		y = rbMinimum(work, work[z]!.right);
		yColor = work[y]!.color;
		x = work[y]!.right;
		if (work[y]!.parent === z) {
			work[x]!.parent = y;
		} else {
			rootId = rbTransplant(work, rootId, y, work[y]!.right);
			work[y]!.right = work[z]!.right;
			work[work[y]!.right]!.parent = y;
		}
		rootId = rbTransplant(work, rootId, z, y);
		work[y]!.left = work[z]!.left;
		work[work[y]!.left]!.parent = y;
		work[y]!.color = work[z]!.color;
	}
	steps.push(step(`Remove ${value}`, 'The node is unlinked, and its successor takes its place when it had two children.', snap(), []));

	if (yColor === 'black') {
		// Fix up the black deficit.
		while (x !== rootId && work[x]!.color === 'black') {
			const xp = work[x]!.parent;
			if (x === work[xp]!.left) {
				let w = work[xp]!.right;
				if (work[w]!.color === 'red') {
					work[w]!.color = 'black';
					work[xp]!.color = 'red';
					rootId = rbRotateLeft(work, rootId, xp);
					w = work[xp]!.right;
					steps.push(step('Rotate and recolour', 'A red sibling is turned black and the parent red, so the deficit has a black sibling to borrow from.', snap(), [w]));
				}
				if (work[work[w]!.left]!.color === 'black' && work[work[w]!.right]!.color === 'black') {
					if (w !== NIL) work[w]!.color = 'red';
					x = xp;
					steps.push(step('Push the deficit up', 'Both of the sibling\u2019s children are black, so the sibling turns red and the deficit moves to the parent.', snap(), [w]));
				} else {
					if (work[work[w]!.right]!.color === 'black') {
						work[work[w]!.left]!.color = 'black';
						work[w]!.color = 'red';
						rootId = rbRotateRight(work, rootId, w);
						w = work[xp]!.right;
						steps.push(step('Rotate the sibling', 'The sibling\u2019s near child is red, so a rotation lines a red child up on the far side.', snap(), [w]));
					}
					work[w]!.color = work[xp]!.color;
					work[xp]!.color = 'black';
					work[work[w]!.right]!.color = 'black';
					rootId = rbRotateLeft(work, rootId, xp);
					x = rootId;
					steps.push(step('Rotate and finish', 'The sibling takes the parent\u2019s colour and the parent turns black, which restores the black height.', snap(), []));
				}
			} else {
				let w = work[xp]!.left;
				if (work[w]!.color === 'red') {
					work[w]!.color = 'black';
					work[xp]!.color = 'red';
					rootId = rbRotateRight(work, rootId, xp);
					w = work[xp]!.left;
					steps.push(step('Rotate and recolour', 'A red sibling is turned black and the parent red, so the deficit has a black sibling to borrow from.', snap(), [w]));
				}
				if (work[work[w]!.right]!.color === 'black' && work[work[w]!.left]!.color === 'black') {
					if (w !== NIL) work[w]!.color = 'red';
					x = xp;
					steps.push(step('Push the deficit up', 'Both of the sibling\u2019s children are black, so the sibling turns red and the deficit moves to the parent.', snap(), [w]));
				} else {
					if (work[work[w]!.left]!.color === 'black') {
						work[work[w]!.right]!.color = 'black';
						work[w]!.color = 'red';
						rootId = rbRotateLeft(work, rootId, w);
						w = work[xp]!.left;
						steps.push(step('Rotate the sibling', 'The sibling\u2019s near child is red, so a rotation lines a red child up on the far side.', snap(), [w]));
					}
					work[w]!.color = work[xp]!.color;
					work[xp]!.color = 'black';
					work[work[w]!.left]!.color = 'black';
					rootId = rbRotateRight(work, rootId, xp);
					x = rootId;
					steps.push(step('Rotate and finish', 'The sibling takes the parent\u2019s colour and the parent turns black, which restores the black height.', snap(), []));
				}
			}
		}
		work[x]!.color = 'black';
	}
	if (rootId !== NIL) work[rootId]!.color = 'black';
	steps.push(step('Done', 'The tree is a valid red-black tree again.', snap(), rootId === NIL ? [] : [rootId]));
	return { state: { kind: 'red-black', root: fromWork(work, rootId) }, steps };
}

// ---------------------------------------------------------------------------
// B-tree algorithms
// ---------------------------------------------------------------------------

function insertKeySorted(node: BTreeNode, value: number): void {
	let i = 0;
	while (i < node.keys.length && node.keys[i]! < value) i += 1;
	node.keys.splice(i, 0, value);
}

function childIndex(node: BTreeNode, value: number): number {
	let i = 0;
	while (i < node.keys.length && value > node.keys[i]!) i += 1;
	return i;
}

interface Overfull {
	node: BTreeNode;
	parent: BTreeNode | null;
	index: number;
}

function findDeepestOverfull(root: BTreeNode, maxKeys: number): Overfull | null {
	let best: Overfull | null = null;
	let bestDepth = -1;
	const visit = (node: BTreeNode, parent: BTreeNode | null, index: number, depth: number): void => {
		if (node.keys.length > maxKeys && depth > bestDepth) {
			best = { node, parent, index };
			bestDepth = depth;
		}
		node.children.forEach((c, i) => visit(c, node, i, depth + 1));
	};
	visit(root, null, 0, 0);
	return best;
}

function btreeSplitLoop(root: BTreeNode, spec: BTreeSpec, steps: TreeStep[], gen: () => string): BTreeNode {
	let current = root;
	const snap = (): TreeState => ({ kind: 'btree', root: cloneBTree(current) });
	let guard = 0;
	while (guard < 200) {
		guard += 1;
		const found = findDeepestOverfull(current, btreeMaxKeys(spec));
		if (!found) break;
		const { node, parent, index } = found;
		const mid = Math.floor(node.keys.length / 2);
		const median = node.keys[mid]!;
		const before = [...node.keys];
		const right: BTreeNode = {
			id: gen(),
			keys: node.keys.slice(mid + 1),
			children: node.children.length ? node.children.slice(mid + 1) : [],
		};
		node.keys = node.keys.slice(0, mid);
		node.children = node.children.length ? node.children.slice(0, mid + 1) : [];
		if (!parent) {
			current = { id: gen(), keys: [median], children: [node, right] };
			steps.push(step(`Split the root`, `The root overflows, so its median ${median} rises into a new root and the tree grows one level.`, snap(), [node.id, right.id]));
		} else {
			parent.keys.splice(index, 0, median);
			parent.children.splice(index + 1, 0, right);
			steps.push(step(`Split [${before.join(' ')}]`, `The median ${median} rises to the parent [${parent.keys.join(' ')}], and the node becomes two.`, snap(), [parent.id, node.id, right.id]));
		}
	}
	return current;
}

function btreeInsertSteps(spec: BTreeSpec, root0: BTreeNode | null, value: number): RunResult {
	let root = cloneBTree(root0);
	const steps: TreeStep[] = [];
	const gen = idGen(root0);
	const snap = (): TreeState => ({ kind: 'btree', root: cloneBTree(root) });

	if (!root) {
		root = { id: gen(), keys: [value], children: [] };
		steps.push(step(`Insert ${value}`, 'The tree is empty, so the value becomes the root.', { kind: 'btree', root }, [root.id]));
		return { state: { kind: 'btree', root }, steps };
	}

	let cur = root;
	while (cur.children.length > 0) {
		const i = childIndex(cur, value);
		steps.push(step(`At [${cur.keys.join(' ')}]`, `${value} falls between the keys, so the search follows child ${i}.`, snap(), [cur.id]));
		cur = cur.children[i]!;
	}
	steps.push(step(`At the leaf [${cur.keys.join(' ')}]`, 'The search reaches a leaf, which is where the key belongs.', snap(), [cur.id]));
	insertKeySorted(cur, value);
	steps.push(step(`Insert ${value}`, `The key goes into the leaf in sorted order, giving [${cur.keys.join(' ')}].`, snap(), [cur.id]));

	if (spec.split) {
		root = btreeSplitLoop(root, spec, steps, gen);
	}
	return { state: { kind: 'btree', root }, steps };
}

interface Underfull {
	node: BTreeNode;
	parent: BTreeNode;
	index: number;
}

function findDeepestUnderfull(root: BTreeNode, minKeys: number): Underfull | null {
	let best: Underfull | null = null;
	let bestDepth = -1;
	const visit = (node: BTreeNode, parent: BTreeNode | null, index: number, depth: number): void => {
		if (parent && node.keys.length < minKeys && depth > bestDepth) {
			best = { node, parent, index };
			bestDepth = depth;
		}
		node.children.forEach((c, i) => visit(c, node, i, depth + 1));
	};
	visit(root, null, 0, 0);
	return best;
}

function borrowFromLeft(node: BTreeNode, left: BTreeNode, parent: BTreeNode, index: number): void {
	node.keys.unshift(parent.keys[index - 1]!);
	parent.keys[index - 1] = left.keys.pop()!;
	if (node.children.length) node.children.unshift(left.children.pop()!);
}

function borrowFromRight(node: BTreeNode, right: BTreeNode, parent: BTreeNode, index: number): void {
	node.keys.push(parent.keys[index]!);
	parent.keys[index] = right.keys.shift()!;
	if (node.children.length) node.children.push(right.children.shift()!);
}

function mergeRight(node: BTreeNode, right: BTreeNode, parent: BTreeNode, index: number): void {
	node.keys.push(parent.keys[index]!, ...right.keys);
	if (node.children.length) node.children.push(...right.children);
	parent.keys.splice(index, 1);
	parent.children.splice(index + 1, 1);
}

function mergeLeft(node: BTreeNode, left: BTreeNode, parent: BTreeNode, index: number): void {
	left.keys.push(parent.keys[index - 1]!, ...node.keys);
	if (left.children.length) left.children.push(...node.children);
	parent.keys.splice(index - 1, 1);
	parent.children.splice(index, 1);
}

function btreeFixLoop(root0: BTreeNode, spec: BTreeSpec): { root: BTreeNode | null; steps: TreeStep[] } {
	let root: BTreeNode | null = root0;
	const steps: TreeStep[] = [];
	const snap = (): TreeState => ({ kind: 'btree', root: cloneBTree(root) });
	const minKeys = btreeMinKeys(spec);
	let guard = 0;
	while (guard < 300) {
		guard += 1;
		if (!root) break;
		if (root.keys.length === 0) {
			if (root.children.length === 1) {
				const child: BTreeNode = root.children[0]!;
				root = child;
				steps.push(step('The root shrinks', 'The root is empty, so its only child becomes the new root and the tree loses a level.', snap(), [child.id]));
				continue;
			}
			if (root.children.length === 0) {
				root = null;
				steps.push(step('The tree is empty', 'The last key left, so the tree is empty.', snap(), []));
				break;
			}
		}
		const found = findDeepestUnderfull(root, minKeys);
		if (!found) break;
		const { node, parent, index } = found;
		const left = index > 0 ? parent.children[index - 1]! : null;
		const right = index < parent.children.length - 1 ? parent.children[index + 1]! : null;
		if (left && left.keys.length > minKeys) {
			const down = parent.keys[index - 1]!;
			const up = left.keys[left.keys.length - 1]!;
			borrowFromLeft(node, left, parent, index);
			steps.push(step(`Borrow from the left sibling`, `${down} comes down from the parent and ${up} goes up, so the node is no longer short.`, snap(), [node.id, left.id]));
		} else if (right && right.keys.length > minKeys) {
			const down = parent.keys[index]!;
			const up = right.keys[0]!;
			borrowFromRight(node, right, parent, index);
			steps.push(step(`Borrow from the right sibling`, `${down} comes down from the parent and ${up} goes up, so the node is no longer short.`, snap(), [node.id, right.id]));
		} else if (right) {
			const separator = parent.keys[index]!;
			mergeRight(node, right, parent, index);
			steps.push(step('Merge with the right sibling', `The node, the separator ${separator} and the right sibling become one node, so the parent loses a key and may need fixing too.`, snap(), [node.id]));
		} else if (left) {
			mergeLeft(node, left, parent, index);
			steps.push(step('Merge with the left sibling', 'The left sibling, the separator, and the node become one node, so the parent loses a key and may need fixing too.', snap(), [left.id]));
		} else {
			break;
		}
	}
	return { root, steps };
}

function btreeDeleteSteps(spec: BTreeSpec, root0: BTreeNode | null, value: number): RunResult {
	let root = cloneBTree(root0);
	const steps: TreeStep[] = [];
	const snap = (): TreeState => ({ kind: 'btree', root: cloneBTree(root) });

	if (!root) {
		steps.push(step(`${value} is not here`, 'The tree is empty, so nothing is removed.', snap(), []));
		return { state: { kind: 'btree', root: null }, steps };
	}

	let cur: BTreeNode | null = root;
	while (cur) {
		const i = cur.keys.indexOf(value);
		if (i >= 0) break;
		if (cur.children.length === 0) {
			steps.push(step(`${value} is not here`, 'The search reaches a leaf that does not hold the key, so nothing is removed.', snap(), [cur.id]));
			return { state: { kind: 'btree', root }, steps };
		}
		const next = childIndex(cur, value);
		steps.push(step(`At [${cur.keys.join(' ')}]`, `${value} is not here, so the search follows child ${next}.`, snap(), [cur.id]));
		cur = cur.children[next]!;
	}
	if (!cur) {
		steps.push(step(`${value} is not here`, 'The search falls off the tree, so nothing is removed.', snap(), []));
		return { state: { kind: 'btree', root }, steps };
	}

	const i = cur.keys.indexOf(value);
	if (cur.children.length === 0) {
		cur.keys.splice(i, 1);
		steps.push(step(`Remove ${value}`, `The key leaves the leaf, giving [${cur.keys.join(' ')}].`, snap(), [cur.id]));
	} else {
		let predNode = cur.children[i]!;
		while (predNode.children.length) predNode = predNode.children[predNode.children.length - 1]!;
		const pred = predNode.keys[predNode.keys.length - 1]!;
		cur.keys[i] = pred;
		predNode.keys.pop();
		steps.push(step(`Replace ${value} with its predecessor ${pred}`, `${pred} is the largest key below ${value}, so it moves up to keep the order.`, snap(), [cur.id]));
		steps.push(step(`Remove ${pred} from the leaf`, `The predecessor leaves its leaf, giving [${predNode.keys.join(' ')}].`, snap(), [predNode.id]));
	}

	const fixed = btreeFixLoop(root, spec);
	steps.push(...fixed.steps);
	return { state: { kind: 'btree', root: fixed.root }, steps };
}

function btreeSplitOnceSteps(spec: BTreeSpec, root0: BTreeNode | null): RunResult | null {
	if (!root0) return null;
	const found = findDeepestOverfull(root0, btreeMaxKeys(spec));
	if (!found) return null;
	const root = cloneBTree(root0)!;
	const steps: TreeStep[] = [];
	const gen = idGen(root0);
	let out: BTreeNode = root;
	const snap = (): TreeState => ({ kind: 'btree', root: cloneBTree(out) });
	// Re-find in the clone so the mutation lands on the tree we will return.
	const target = findDeepestOverfull(root, btreeMaxKeys(spec))!;
	const { node, parent, index } = target;
	const mid = Math.floor(node.keys.length / 2);
	const median = node.keys[mid]!;
	const before = [...node.keys];
	const right: BTreeNode = {
		id: gen(),
		keys: node.keys.slice(mid + 1),
		children: node.children.length ? node.children.slice(mid + 1) : [],
	};
	node.keys = node.keys.slice(0, mid);
	node.children = node.children.length ? node.children.slice(0, mid + 1) : [];
	if (!parent) {
		out = { id: gen(), keys: [median], children: [node, right] };
		steps.push(step('Split the root', `The root overflows, so its median ${median} rises into a new root.`, snap(), [node.id, right.id]));
	} else {
		parent.keys.splice(index, 0, median);
		parent.children.splice(index + 1, 0, right);
		steps.push(step(`Split [${before.join(' ')}]`, `The median ${median} rises to the parent [${parent.keys.join(' ')}], and the node becomes two.`, snap(), [parent.id, node.id, right.id]));
	}
	return { state: { kind: 'btree', root: out }, steps };
}

// ---------------------------------------------------------------------------
// Dispatch
// ---------------------------------------------------------------------------

function runBinary(spec: BinarySpec, state: BinaryState, op: Operation): RunResult | null {
	const value = op.value ?? 0;

	if (op.kind === 'lookup') {
		const root = cloneBinary(state.root);
		const steps: TreeStep[] = [];
		const snap = (): TreeState => ({ kind: state.kind, root: cloneBinary(root) });
		let cur = root;
		if (!cur) {
			steps.push(step('The tree is empty', `${value} is not here.`, snap(), []));
			return { state, steps };
		}
		while (cur) {
			if (value === cur.value) {
				steps.push(step(`Found ${value}`, `The search stops at ${value}.`, snap(), [cur.id]));
				return { state, steps };
			}
			steps.push(step(`Compare ${value} with ${cur.value}`, value < cur.value ? `${value} is smaller, so the search goes left.` : `${value} is larger, so the search goes right.`, snap(), [cur.id]));
			cur = value < cur.value ? cur.left : cur.right;
		}
		steps.push(step(`Not in the tree`, `${value} is not here.`, snap(), []));
		return { state, steps };
	}

	if (spec.kind === 'bst') {
		if (op.kind === 'insert') return bstInsertSteps('bst', state.root, value, 'black');
		if (op.kind === 'delete') return bstDeleteSteps('bst', state.root, value);
		return null;
	}

	if (spec.kind === 'avl') {
		if (op.kind === 'insert') {
			const inserted = bstInsertSteps('avl', state.root, value, 'black');
			if (!spec.rebalance) return inserted;
			const root = inserted.state.root as BinaryNode | null;
			if (!root) return inserted;
			const fixed = avlFixSteps(root, inserted.steps, 'avl');
			return { state: { kind: 'avl', root: fixed }, steps: inserted.steps };
		}
		if (op.kind === 'delete') {
			const removed = bstDeleteSteps('avl', state.root, value);
			if (!spec.rebalance) return removed;
			const root = removed.state.root as BinaryNode | null;
			if (!root) return removed;
			const fixed = avlFixSteps(root, removed.steps, 'avl');
			return { state: { kind: 'avl', root: fixed }, steps: removed.steps };
		}
		if (op.kind === 'rotate') return avlRotateSteps(spec, state, []);
		return null;
	}

	// red-black
	if (op.kind === 'insert') {
		if (spec.rebalance) return rbInsertSteps(state.root, value);
		return bstInsertSteps('red-black', state.root, value, 'red');
	}
	if (op.kind === 'delete') {
		if (spec.rebalance) return rbDeleteSteps(state.root, value);
		return bstDeleteSteps('red-black', state.root, value);
	}
	return null;
}

function runBTree(spec: BTreeSpec, state: BTreeState, op: Operation): RunResult | null {
	const value = op.value ?? 0;
	if (op.kind === 'lookup') {
		const root = cloneBTree(state.root);
		const steps: TreeStep[] = [];
		const snap = (): TreeState => ({ kind: 'btree', root: cloneBTree(root) });
		let cur = root;
		if (!cur) {
			steps.push(step('The tree is empty', `${value} is not here.`, snap(), []));
			return { state, steps };
		}
		while (cur) {
			if (cur.keys.includes(value)) {
				steps.push(step(`Found ${value}`, `The key is in the node [${cur.keys.join(' ')}].`, snap(), [cur.id]));
				return { state, steps };
			}
			if (cur.children.length === 0) {
				steps.push(step(`Not in the tree`, `${value} is not in the leaf [${cur.keys.join(' ')}].`, snap(), [cur.id]));
				return { state, steps };
			}
			const i = childIndex(cur, value);
			steps.push(step(`At [${cur.keys.join(' ')}]`, `${value} is not here, so the search follows child ${i}.`, snap(), [cur.id]));
			cur = cur.children[i]!;
		}
		return { state, steps };
	}
	if (op.kind === 'insert') return btreeInsertSteps(spec, state.root, value);
	if (op.kind === 'delete') return btreeDeleteSteps(spec, state.root, value);
	if (op.kind === 'split') return btreeSplitOnceSteps(spec, state.root);
	return null;
}

/** Run one operation, producing both the next state and the frames of its animation. */
export function run(spec: TreeSpec, state: TreeState, op: Operation): RunResult | null {
	if (state.kind === 'btree') {
		if (spec.kind !== 'btree') return null;
		return runBTree(spec, state, op);
	}
	if (spec.kind === 'btree') return null;
	return runBinary(spec, state, op);
}

// ---------------------------------------------------------------------------
// The verdict
// ---------------------------------------------------------------------------

function kindLabel(kind: TreeKind): string {
	if (kind === 'bst') return 'binary search tree';
	if (kind === 'avl') return 'AVL tree';
	if (kind === 'red-black') return 'red-black tree';
	return 'B-tree';
}

function binaryContains(root: BinaryNode | null, value: number): boolean {
	return containsValue(root, value);
}

function treeContains(spec: TreeSpec, state: TreeState, value: number): boolean {
	if (state.kind === 'btree') return btreeContains(state.root, value);
	return binaryContains(state.root, value);
}

function validWhy(spec: TreeSpec, state: TreeState, op: Operation, result: RunResult): string {
	const value = op.value ?? 0;
	const rotations = result.steps.filter((s) => s.title.startsWith('Rotate')).length;
	const splits = result.steps.filter((s) => s.title.startsWith('Split')).length;
	const merges = result.steps.filter((s) => s.title.startsWith('Merge')).length;
	const parts: string[] = [];
	if (rotations) parts.push(`${rotations} ${rotations === 1 ? 'rotation' : 'rotations'}`);
	if (splits) parts.push(`${splits} ${splits === 1 ? 'split' : 'splits'}`);
	if (merges) parts.push(`${merges} ${merges === 1 ? 'merge' : 'merges'}`);
	const tail = parts.length ? ` The tree rebalanced with ${parts.join(' and ')}.` : '';

	if (op.kind === 'lookup') {
		return treeContains(spec, state, value) ? `Found ${value}.` : `${value} is not in the tree.`;
	}
	if (op.kind === 'insert') {
		if (treeContains(spec, state, value)) return `${value} is already in the tree, so nothing is added.`;
		return `Inserted ${value}.${tail}`;
	}
	if (op.kind === 'delete') {
		if (!treeContains(spec, state, value)) return `${value} is not in the tree, so nothing is removed.`;
		return `Removed ${value}.${tail}`;
	}
	if (op.kind === 'rotate') return 'One rotation restored the balance.';
	if (op.kind === 'split') return 'The overfull node was split and its median rose to the parent.';
	return 'Done.';
}

function notPossibleWhy(spec: TreeSpec, state: TreeState, op: Operation): string {
	if (op.kind === 'rotate') return 'Every node is within a balance factor of one, so no rotation is needed.';
	if (op.kind === 'split') {
		const max = spec.kind === 'btree' ? btreeMaxKeys(spec) : 0;
		return `Every node holds at most ${max} keys, so there is nothing to split.`;
	}
	return `A ${kindLabel(spec.kind)} does not support ${op.kind}.`;
}

function costFor(spec: TreeSpec, state: TreeState, op: Operation): string {
	if (op.kind === 'rotate') return 'O(1)';
	if (op.kind === 'split') return 'O(order)';
	if (state.kind === 'btree') return 'O(log n)';
	const n = size(state.root);
	const h = height(state.root);
	return asymptotic(h, n);
}

/**
 * The verdict for one operation: whether it is possible, why, what it costs, and
 * whether the tree's invariant still holds afterwards. Pure: same inputs, same
 * answer, no canvas and no clock.
 */
export function verdict(spec: TreeSpec, state: TreeState, op: Operation): TreeVerdict {
	const result = run(spec, state, op);
	if (!result) {
		return { valid: false, why: notPossibleWhy(spec, state, op), cost: NOT_POSSIBLE, invariant: invariant(spec, state) };
	}
	return { valid: true, why: validWhy(spec, state, op, result), cost: costFor(spec, state, op), invariant: invariant(spec, result.state) };
}
