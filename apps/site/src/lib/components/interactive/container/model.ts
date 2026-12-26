/**
 * The model behind the container builder: the pure state transitions and the
 * animation frames for one operation. Nothing here touches the DOM. `apply`
 * turns an operation into the next state, and `stepsFor` turns the same operation
 * into a short list of frames, each with the state to draw and what to light up,
 * so Play mode can walk the operation one move at a time.
 */
import {
	siftDown,
	siftUp,
	verdict,
	type ContainerSpec,
	type ContainerState,
	type HeapItem,
	type HeapSpec,
	type HeapState,
	type LinearItem,
	type LinearState,
	type Operation,
	type OperationKind,
	type SiftFrame,
	type Verdict,
} from './verdict';

/** One frame of an operation: the state to draw and the indices to light up. */
export interface ContainerStep {
	title: string;
	detail: string;
	state: ContainerState;
	focus: number[];
}

/** A fresh value id that no value in the linear container already uses. */
export function nextLinearId(state: LinearState): string {
	const taken = new Set(state.items.map((it) => it.id));
	let n = state.items.length + 1;
	while (taken.has(`v${n}`)) n += 1;
	return `v${n}`;
}

/** A fresh value id that no value in the heap already uses. */
export function nextHeapId(state: HeapState): string {
	const taken = new Set(state.items.map((it) => it.id));
	let n = state.items.length + 1;
	while (taken.has(`h${n}`)) n += 1;
	return `h${n}`;
}

/**
 * One value swap of a sift on the keyed array: the items after it and the two
 * values that moved. The ids travel with the values, so the renderer keys cells
 * by id and slides the two values that swap.
 */
export interface ValueSiftFrame {
	items: HeapItem[];
	child: number;
	parent: number;
	moved: number;
	displaced: number;
}

/**
 * Replay the index swaps a pure sift recorded onto a keyed array, so each id
 * stays with its value. The pure numeric sift decides the swaps; this only keeps
 * the identity that the renderer needs. It is the same arithmetic, applied to
 * items instead of numbers.
 */
function replaySift(items: HeapItem[], frames: SiftFrame[]): { frames: ValueSiftFrame[]; result: HeapItem[] } {
	const a = items.map((it) => ({ ...it }));
	const out: ValueSiftFrame[] = [];
	for (const f of frames) {
		const moved = a[f.child]!;
		a[f.child] = a[f.parent]!;
		a[f.parent] = moved;
		out.push({ items: a.map((it) => ({ ...it })), child: f.child, parent: f.parent, moved: f.moved, displaced: f.displaced });
	}
	return { frames: out, result: a };
}

/** Sift a keyed heap up, keeping each value's id, so the moving pair can be seen. */
export function siftUpKeyed(items: HeapItem[], order: 'min' | 'max'): { frames: ValueSiftFrame[]; result: HeapItem[] } {
	return replaySift(items, siftUp(items.map((it) => it.value), order).frames);
}

/** Sift a keyed heap down, keeping each value's id. */
export function siftDownKeyed(items: HeapItem[], order: 'min' | 'max'): { frames: ValueSiftFrame[]; result: HeapItem[] } {
	return replaySift(items, siftDown(items.map((it) => it.value), order).frames);
}

/** Apply an operation to a state. An impossible operation leaves the state. */
export function applyOperation(spec: ContainerSpec, state: ContainerState, op: Operation): ContainerState {
	if (!verdict(spec, state, op).valid) return state;

	if (state.kind === 'heap' && spec.kind === 'heap') {
		const items = state.items.map((it) => ({ ...it }));
		if (op.kind === 'insert') {
			items.push({ id: nextHeapId(state), value: Number(op.value) });
			return { kind: 'heap', items: siftUpKeyed(items, spec.order).result };
		}
		if (op.kind === 'extract') {
			const last = items.pop()!;
			if (items.length === 0) return { kind: 'heap', items };
			items[0] = last;
			return { kind: 'heap', items: siftDownKeyed(items, spec.order).result };
		}
		return state;
	}

	if (state.kind !== 'heap' && spec.kind !== 'heap') {
		const items: LinearItem[] = state.items.map((it) => ({ ...it }));
		switch (op.kind) {
			case 'push':
			case 'enqueue':
			case 'pushBack':
				items.push({ id: nextLinearId(state), value: op.value ?? '?' });
				break;
			case 'pushFront':
				items.unshift({ id: nextLinearId(state), value: op.value ?? '?' });
				break;
			case 'dequeue':
			case 'popFront':
				items.shift();
				break;
			case 'pop':
			case 'popBack':
				items.pop();
				break;
			default:
				break;
		}
		return { kind: state.kind, items };
	}

	return state;
}

function linearSteps(spec: ContainerSpec, state: LinearState, op: Operation): ContainerStep[] {
	const n = state.items.length;
	const top = state.items[n - 1]?.value ?? '?';
	const front = state.items[0]?.value ?? '?';
	const applied = applyOperation(spec, state, op);

	switch (op.kind) {
		case 'push':
			return [
				{
					title: `Place ${op.value} on top`,
					detail: `${op.value} goes on top of the stack, above ${n > 0 ? top : 'nothing'}.`,
					state: applied,
					focus: [n],
				},
			];
		case 'pop':
			return [
				{
					title: `Lift ${top} off the top`,
					detail: `The top value ${top} leaves, and ${n > 1 ? (state.items[n - 2] ?? '?') : 'nothing'} becomes the new top.`,
					state: applied,
					focus: [],
				},
			];
		case 'peek':
			return [{ title: `Read ${top} at the top`, detail: `The top value ${top} is read and stays in place.`, state, focus: [n - 1] }];
		case 'enqueue':
			return [
				{
					title: `Add ${op.value} at the back`,
					detail: `${op.value} joins the back of the queue, behind ${n > 0 ? top : 'nothing'}.`,
					state: applied,
					focus: [n],
				},
			];
		case 'dequeue':
			return [
				{
					title: `Remove ${front} from the front`,
					detail: `The front value ${front} leaves, and the rest step forward.`,
					state: applied,
					focus: [],
				},
			];
		case 'pushFront':
			return [{ title: `Place ${op.value} at the front`, detail: `${op.value} goes on the front end.`, state: applied, focus: [0] }];
		case 'pushBack':
			return [{ title: `Place ${op.value} at the back`, detail: `${op.value} goes on the back end.`, state: applied, focus: [n] }];
		case 'popFront':
			return [{ title: `Remove ${front} from the front`, detail: `The front value ${front} leaves.`, state: applied, focus: [] }];
		case 'popBack':
			return [{ title: `Remove ${top} from the back`, detail: `The back value ${top} leaves.`, state: applied, focus: [] }];
		case 'peekFront':
			return [{ title: `Read ${front} at the front`, detail: `The front value ${front} is read and stays.`, state, focus: [0] }];
		case 'peekBack':
			return [{ title: `Read ${top} at the back`, detail: `The back value ${top} is read and stays.`, state, focus: [n - 1] }];
		default:
			return [];
	}
}

function heapSteps(spec: HeapSpec, state: HeapState, op: Operation): ContainerStep[] {
	const steps: ContainerStep[] = [];
	const rootWord = spec.order === 'min' ? 'smallest' : 'largest';
	const parentWord = spec.order === 'min' ? 'larger' : 'smaller';

	if (op.kind === 'insert') {
		const v = Number(op.value);
		const items: HeapItem[] = [...state.items.map((it) => ({ ...it })), { id: nextHeapId(state), value: v }];
		steps.push({
			title: `Append ${v}`,
			detail: `${v} is written at the end of the array, index ${items.length - 1}, so the array stays packed.`,
			state: { kind: 'heap', items: items.map((it) => ({ ...it })) },
			focus: [items.length - 1],
		});
		const { frames, result } = siftUpKeyed(items, spec.order);
		for (const f of frames) {
			steps.push({
				title: `Sift up: ${f.moved} rises`,
				detail: `${f.moved} outranks its parent ${f.displaced}, and a parent must be no ${parentWord} than its children, so they swap.`,
				state: { kind: 'heap', items: f.items },
				focus: [f.parent, f.child],
			});
		}
		steps.push({
			title: 'The heap property holds',
			detail: `Every parent is now no ${parentWord} than its children, so the root holds the ${rootWord} value.`,
			state: { kind: 'heap', items: result },
			focus: [],
		});
		return steps;
	}

	if (op.kind === 'extract') {
		const root = state.items[0]!.value;
		const items = state.items.map((it) => ({ ...it }));
		steps.push({
			title: `Take the root ${root}`,
			detail: `The root holds the ${rootWord} value, so it is the one to remove.`,
			state,
			focus: [0],
		});
		const last = items.pop()!;
		if (items.length === 0) {
			steps.push({
				title: 'The heap is empty',
				detail: `${root} was the only value, so the array is now empty.`,
				state: { kind: 'heap', items: [] },
				focus: [],
			});
			return steps;
		}
		items[0] = last;
		steps.push({
			title: `Move ${last.value} to the root`,
			detail: `The last array slot, ${last.value}, is moved to the root so the array stays packed, then it sifts down.`,
			state: { kind: 'heap', items: items.map((it) => ({ ...it })) },
			focus: [0],
		});
		const { frames, result } = siftDownKeyed(items, spec.order);
		for (const f of frames) {
			steps.push({
				title: `Sift down: ${f.moved} rises`,
				detail: `${f.moved} is the ${rootWord} child, so it rises above its parent ${f.displaced}.`,
				state: { kind: 'heap', items: f.items },
				focus: [f.parent, f.child],
			});
		}
		steps.push({
			title: 'The heap property holds',
			detail: `The array is packed again and every parent is no ${parentWord} than its children.`,
			state: { kind: 'heap', items: result },
			focus: [],
		});
		return steps;
	}

	if (op.kind === 'peekRoot') {
		const root = state.items[0]!.value;
		return [{ title: `Peek the root ${root}`, detail: `The root holds the ${rootWord} value, read without removing it.`, state, focus: [0] }];
	}

	return steps;
}

/**
 * The frames for one operation: the moves it makes, in order, each with the state
 * to draw and what to light up. An impossible operation has no frames.
 */
export function stepsFor(spec: ContainerSpec, state: ContainerState, op: Operation): ContainerStep[] {
	if (!verdict(spec, state, op).valid) return [];
	if (state.kind === 'heap' && spec.kind === 'heap') return heapSteps(spec, state, op);
	if (state.kind !== 'heap' && spec.kind !== 'heap') return linearSteps(spec, state, op);
	return [];
}

/** A frame of the play-through, with the operation and its verdict attached. */
export interface PlayFrame extends ContainerStep {
	op: Operation;
	verdict: Verdict;
}

/**
 * Flatten a scripted sequence of operations into the frames Play mode walks. Each
 * operation contributes its own frames; an impossible one contributes a single
 * frame so its verdict is still shown rather than skipped.
 */
export function playFrames(spec: ContainerSpec, initial: ContainerState, ops: Operation[]): PlayFrame[] {
	let state = initial;
	const frames: PlayFrame[] = [];
	for (const op of ops) {
		const v = verdict(spec, state, op);
		const steps = stepsFor(spec, state, op);
		if (steps.length === 0) {
			frames.push({ title: 'Not possible', detail: v.why, state, focus: [], op, verdict: v });
		} else {
			for (const step of steps) frames.push({ ...step, op, verdict: v });
		}
		state = applyOperation(spec, state, op);
	}
	return frames;
}

/** A short, plain label for an operation, for the readout. */
export function operationLabel(op: Operation, spec?: ContainerSpec): string {
	const value = op.value ?? '';
	switch (op.kind) {
		case 'push':
			return `Push ${value}`;
		case 'pop':
			return 'Pop';
		case 'peek':
			return 'Peek';
		case 'enqueue':
			return `Enqueue ${value}`;
		case 'dequeue':
			return 'Dequeue';
		case 'pushFront':
			return `Push ${value} at the front`;
		case 'pushBack':
			return `Push ${value} at the back`;
		case 'popFront':
			return 'Pop the front';
		case 'popBack':
			return 'Pop the back';
		case 'peekFront':
			return 'Peek the front';
		case 'peekBack':
			return 'Peek the back';
		case 'insert':
			return `Insert ${value}`;
		case 'extract':
			return spec?.kind === 'heap' && spec.order === 'max' ? 'Extract the largest' : 'Extract the smallest';
		case 'peekRoot':
			return 'Peek the root';
		default:
			return op.kind;
	}
}

/** A short label for an operation button, in the builder's composer. */
export function operationButtonLabel(kind: OperationKind): string {
	switch (kind) {
		case 'pushFront':
			return 'push front';
		case 'pushBack':
			return 'push back';
		case 'popFront':
			return 'pop front';
		case 'popBack':
			return 'pop back';
		case 'peekFront':
			return 'peek front';
		case 'peekBack':
			return 'peek back';
		case 'peekRoot':
			return 'peek';
		default:
			return kind;
	}
}
