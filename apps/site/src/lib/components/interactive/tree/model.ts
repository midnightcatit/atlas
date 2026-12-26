/**
 * The model behind the tree builders: the pure state transitions and the frames
 * of one operation. Nothing here touches the DOM. `applyOperation` turns an
 * operation into the next state, and `stepsFor` turns the same operation into a
 * short list of frames, each with the tree to draw and the nodes to light up, so
 * Play mode can walk the operation one move at a time. The reasoning itself lives
 * in the verdict core; this file only adapts it for the component.
 */
import {
	inOrderValues,
	run,
	verdict,
	type BTreeNode,
	type BinaryNode,
	type Operation,
	type OperationKind,
	type TreeSpec,
	type TreeState,
	type TreeStep,
	type TreeVerdict,
} from './verdict';

export type { TreeStep } from './verdict';

/** A frame of the play-through, with the operation and its verdict attached. */
export interface PlayFrame extends TreeStep {
	op: Operation;
	verdict: TreeVerdict;
}

/** The operations a tree offers in Build mode. */
export function opKindsFor(spec: TreeSpec): OperationKind[] {
	if (spec.kind === 'avl') return ['insert', 'delete', 'lookup', 'rotate'];
	if (spec.kind === 'btree') return ['insert', 'delete', 'lookup', 'split'];
	return ['insert', 'delete', 'lookup'];
}

/** Apply an operation to a state. An impossible operation leaves the state. */
export function applyOperation(spec: TreeSpec, state: TreeState, op: Operation): TreeState {
	const result = run(spec, state, op);
	return result ? result.state : state;
}

/**
 * The frames for one operation: the moves it makes, in order, each with the tree
 * to draw and the nodes to light up. An impossible operation has no frames.
 */
export function stepsFor(spec: TreeSpec, state: TreeState, op: Operation): TreeStep[] {
	const result = run(spec, state, op);
	return result ? result.steps : [];
}

/**
 * Flatten a scripted sequence of operations into the frames Play mode walks. Each
 * operation contributes its own frames; an impossible one contributes a single
 * frame so its verdict is still shown rather than skipped.
 */
export function playFrames(spec: TreeSpec, initial: TreeState, ops: Operation[]): PlayFrame[] {
	let state = initial;
	const frames: PlayFrame[] = [];
	for (const op of ops) {
		const v = verdict(spec, state, op);
		const steps = stepsFor(spec, state, op);
		if (steps.length === 0) {
			frames.push({ title: 'Not possible', detail: v.why, state, focus: [], op, verdict: v });
		} else {
			for (const s of steps) frames.push({ ...s, op, verdict: v });
		}
		state = applyOperation(spec, state, op);
	}
	return frames;
}

/** A short, plain label for an operation, for the readout. */
export function operationLabel(op: Operation): string {
	const value = op.value ?? 0;
	if (op.kind === 'insert') return `Insert ${value}`;
	if (op.kind === 'delete') return `Delete ${value}`;
	if (op.kind === 'lookup') return `Lookup ${value}`;
	if (op.kind === 'rotate') return 'Rotate the unbalanced node';
	return 'Split the overfull node';
}

/** A sensible value to seed the composer with, for the tree on screen. */
export function suggestValue(state: TreeState): number {
	const values: number[] = [];
	if (state.kind === 'btree') {
		const walk = (node: BTreeNode | null): void => {
			if (!node) return;
			values.push(...node.keys);
			for (const c of node.children) walk(c);
		};
		walk(state.root);
	} else {
		const walk = (node: BinaryNode | null): void => {
			if (!node) return;
			values.push(node.value);
			walk(node.left);
			walk(node.right);
		};
		walk(state.root);
	}
	if (values.length === 0) return 10;
	return Math.max(...values) + 5;
}

/** The ids of every node in a state, for filtering a preview highlight. */
export function existingIds(state: TreeState): Set<string> {
	const ids = new Set<string>();
	if (state.kind === 'btree') {
		const walk = (node: BTreeNode | null): void => {
			if (!node) return;
			ids.add(node.id);
			for (const c of node.children) walk(c);
		};
		walk(state.root);
	} else {
		const walk = (node: BinaryNode | null): void => {
			if (!node) return;
			ids.add(node.id);
			walk(node.left);
			walk(node.right);
		};
		walk(state.root);
	}
	return ids;
}

/** A plain sentence describing the tree, for a reader who cannot see the drawing. */
export function describeTree(state: TreeState): string {
	if (state.kind === 'btree') {
		const queue: BTreeNode[] = state.root ? [state.root] : [];
		const nodes: string[] = [];
		while (queue.length) {
			const node = queue.shift()!;
			nodes.push(`[${node.keys.join(' ')}]`);
			for (const c of node.children) queue.push(c);
		}
		return nodes.length ? `A B-tree, top to bottom: ${nodes.join(' ')}.` : 'An empty B-tree.';
	}
	const values = inOrderValues(state.root);
	const name = state.kind === 'bst' ? 'binary search tree' : state.kind === 'avl' ? 'AVL tree' : 'red-black tree';
	return values.length ? `A ${name} with keys in order: ${values.join(', ')}.` : `An empty ${name}.`;
}
