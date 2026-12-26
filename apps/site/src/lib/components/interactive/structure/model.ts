/**
 * The model behind the structure builder: the pure state transitions and the
 * animation frames for one operation. Nothing here touches the DOM. `apply`
 * turns an operation into the next state, and `stepsFor` turns the same
 * operation into a short list of frames, each with the state to draw and what to
 * light up, so Play mode can walk the operation one move at a time.
 */
import {
	hashKey,
	verdict,
	type ArrayItem,
	type ArrayState,
	type HashState,
	type ListState,
	type Operation,
	type StructureSpec,
	type StructureState,
	type Verdict,
} from './verdict';

/** One frame of an operation: the state to draw and the thing to light up. */
export interface StructureStep {
	title: string;
	detail: string;
	state: StructureState;
	focus: (number | string)[];
}

/** A fresh node id that no node in the list already uses. */
export function nextNodeId(state: ListState): string {
	const taken = new Set(state.nodes.map((n) => n.id));
	let n = state.nodes.length + 1;
	while (taken.has(`n${n}`)) n += 1;
	return `n${n}`;
}

/** A fresh element id that no element in the array already uses. */
export function nextItemId(state: ArrayState): string {
	const taken = new Set(state.items.map((it) => it.id));
	let n = state.items.length + 1;
	while (taken.has(`a${n}`)) n += 1;
	return `a${n}`;
}

/** The transient empty slot that opens while a value shifts. */
function hole(): ArrayItem {
	return { id: 'gap', value: '', hole: true };
}

/** The bucket a key lands in, honouring an explicit pin. */
export function bucketFor(spec: StructureSpec, op: Operation): number {
	if (op.bucket !== undefined) return op.bucket;
	if (spec.kind === 'hash-table') return hashKey(op.value ?? '', spec.buckets);
	return 0;
}

/** The largest index an insert may use for the current state. */
export function maxInsertIndex(state: StructureState): number {
	if (state.kind === 'array') return state.items.length;
	if (state.kind === 'linked-list') return state.nodes.length;
	return 0;
}

/** The largest index an existing value sits at, or -1 when empty. */
export function maxExistingIndex(state: StructureState): number {
	if (state.kind === 'array') return state.items.length - 1;
	if (state.kind === 'linked-list') return state.nodes.length - 1;
	return -1;
}

/** Apply an operation to a state. An impossible operation leaves the state. */
export function applyOperation(spec: StructureSpec, state: StructureState, op: Operation): StructureState {
	if (!verdict(spec, state, op).valid) return state;

	if (state.kind === 'array') {
		const items = state.items.map((it) => ({ ...it }));
		if (op.kind === 'insert') {
			const i = op.index ?? items.length;
			const value = op.value ?? '?';
			const len = items.length + 1;
			const capacity = len > state.capacity ? (spec.kind === 'array' && spec.doubling ? Math.max(state.capacity * 2, len) : len) : state.capacity;
			items.splice(i, 0, { id: nextItemId(state), value });
			return { kind: 'array', items, capacity };
		}
		if (op.kind === 'delete') {
			const i = op.index ?? -1;
			items.splice(i, 1);
			return { kind: 'array', items, capacity: state.capacity };
		}
		if (op.kind === 'move') {
			const from = op.from ?? -1;
			const to = op.index ?? -1;
			const [moved] = items.splice(from, 1);
			items.splice(to, 0, moved ?? { id: nextItemId(state), value: '?' });
			return { kind: 'array', items, capacity: state.capacity };
		}
		return state;
	}

	if (state.kind === 'linked-list') {
		const nodes = state.nodes.map((n) => ({ ...n }));
		if (op.kind === 'insert') {
			const i = op.index ?? nodes.length;
			nodes.splice(i, 0, { id: nextNodeId(state), value: op.value ?? '?' });
			return { kind: 'linked-list', nodes };
		}
		if (op.kind === 'delete') {
			nodes.splice(op.index ?? -1, 1);
			return { kind: 'linked-list', nodes };
		}
		return state;
	}

	// hash table
	const buckets = state.buckets.map((chain) => [...chain]);
	const key = op.value ?? '';
	const b = bucketFor(spec, op);
	if (b < 0 || b >= buckets.length) return state;
	if (op.kind === 'insert') {
		if (!buckets[b]!.includes(key)) buckets[b]!.push(key);
		return { kind: 'hash-table', buckets };
	}
	if (op.kind === 'delete') {
		buckets[b] = buckets[b]!.filter((k) => k !== key);
		return { kind: 'hash-table', buckets };
	}
	return state;
}

function arraySteps(spec: StructureSpec, state: ArrayState, op: Operation): StructureStep[] {
	const n = state.items.length;
	const steps: StructureStep[] = [];
	const snapshot = () => state.items.map((it) => ({ ...it }));

	if (op.kind === 'insert') {
		const i = op.index ?? n;
		const value = op.value ?? '?';
		if (i === n && n < state.capacity) {
			steps.push({
				title: `Write ${value}`,
				detail: 'There is a free slot at the end, so the value is written in place.',
				state: applyOperation(spec, state, op),
				focus: [n],
			});
			return steps;
		}
		if (i === n && n >= state.capacity && spec.kind === 'array' && spec.doubling) {
			steps.push({
				title: 'The buffer is full',
				detail: 'There is no free slot at the end, so the append cannot just write in place.',
				state,
				focus: state.items.map((_, k) => k),
			});
			steps.push({
				title: 'Double the buffer and copy',
				detail: `The buffer grows from ${state.capacity} slots to ${state.capacity * 2}, and every value is copied across.`,
				state: { kind: 'array', items: snapshot(), capacity: state.capacity * 2 },
				focus: state.items.map((_, k) => k),
			});
			steps.push({
				title: 'Write the value',
				detail: 'With room made, the new value goes into the free slot at the end.',
				state: applyOperation(spec, state, op),
				focus: [n],
			});
			return steps;
		}

		// Open a gap and shift the tail right, one value at a time.
		const width = n + 1;
		const grows = width > state.capacity;
		const capacity = grows
			? spec.kind === 'array' && spec.doubling
				? Math.max(state.capacity * 2, width)
				: width
			: state.capacity;
		if (grows) {
			steps.push({
				title: 'The buffer grows',
				detail: `There is no free slot, so the buffer is reallocated to ${capacity} slots before the gap opens.`,
				state: { kind: 'array', items: snapshot(), capacity },
				focus: [],
			});
		}
		const gap = hole();
		const working: ArrayItem[] = [...snapshot(), gap];
		for (let k = n; k > i; k--) {
			const moved = working[k - 1]!;
			working[k] = moved;
			working[k - 1] = gap;
			steps.push({
				title: `Shift ${moved.value} right`,
				detail: `${moved.value} moves one slot right to open the gap at index ${i}.`,
				state: { kind: 'array', items: working.map((it) => ({ ...it })), capacity },
				focus: [k],
			});
		}
		steps.push({
			title: `Write ${value}`,
			detail: `The gap at index ${i} is filled with ${value}.`,
			state: applyOperation(spec, state, op),
			focus: [i],
		});
		return steps;
	}

	if (op.kind === 'delete') {
		const i = op.index ?? -1;
		const removed = state.items[i]?.value ?? '?';
		const gap = hole();
		const working = snapshot();
		working[i] = gap;
		steps.push({
			title: `Remove ${removed}`,
			detail: `The value at index ${i} is lifted out, leaving a gap.`,
			state: { kind: 'array', items: working.map((it) => ({ ...it })), capacity: state.capacity },
			focus: [i],
		});
		for (let k = i; k < n - 1; k++) {
			const moved = working[k + 1]!;
			working[k] = moved;
			working[k + 1] = gap;
			steps.push({
				title: `Shift ${moved.value} left`,
				detail: `${moved.value} moves one slot left to close the gap.`,
				state: { kind: 'array', items: working.map((it) => ({ ...it })), capacity: state.capacity },
				focus: [k],
			});
		}
		steps.push({
			title: 'The gap is closed',
			detail: 'The array is contiguous again, one value shorter.',
			state: applyOperation(spec, state, op),
			focus: [],
		});
		return steps;
	}

	if (op.kind === 'move') {
		const from = op.from ?? -1;
		const to = op.index ?? -1;
		const value = state.items[from]?.value ?? '?';
		steps.push({
			title: `Lift ${value} out`,
			detail: `The value at index ${from} is lifted and carried to index ${to}.`,
			state,
			focus: [from],
		});
		steps.push({
			title: `Drop ${value} at index ${to}`,
			detail: `The values between index ${from} and ${to} shift to make room, and ${value} lands at index ${to}.`,
			state: applyOperation(spec, state, op),
			focus: [to],
		});
		return steps;
	}

	// lookup
	if (op.index !== undefined) {
		steps.push({
			title: `Go to index ${op.index}`,
			detail: 'The address is the start plus the index, so the slot is reached in one step.',
			state,
			focus: [op.index],
		});
		return steps;
	}
	for (let k = 0; k < n; k++) {
		steps.push({
			title: `Compare index ${k}`,
			detail: state.items[k]?.value === op.value ? `Found ${op.value} at index ${k}.` : `${state.items[k]?.value} is not ${op.value}, so the scan moves on.`,
			state,
			focus: [k],
		});
		if (state.items[k]?.value === op.value) break;
	}
	return steps;
}

function listSteps(spec: StructureSpec, state: ListState, op: Operation): StructureStep[] {
	const n = state.nodes.length;
	const steps: StructureStep[] = [];

	if (op.kind === 'insert') {
		const i = op.index ?? n;
		const value = op.value ?? '?';
		const newId = nextNodeId(state);
		const applied = applyOperation(spec, state, op);
		if (i === 0) {
			steps.push({
				title: `Point ${newId} at the old head`,
				detail: `The new node ${value} is given the address of the current head, ${state.nodes[0]?.value ?? 'nothing'}.`,
				state,
				focus: [newId],
			});
			steps.push({
				title: 'Move the head',
				detail: `${value} becomes the head, and the rest of the list hangs off it.`,
				state: applied,
				focus: [newId],
			});
			return steps;
		}
		if (i === n && spec.kind === 'linked-list' && spec.tail) {
			steps.push({
				title: 'Link the tail',
				detail: 'The tail pointer reaches the last node directly, so the new node is attached in one step.',
				state: applied,
				focus: [newId],
			});
			return steps;
		}
		for (let k = 0; k < i; k++) {
			steps.push({
				title: `Follow pointer ${k}`,
				detail: `The walk moves from ${state.nodes[k]?.value} to the next node, one pointer at a time.`,
				state,
				focus: [state.nodes[k]!.id],
			});
		}
		steps.push({
			title: `Splice in ${value}`,
			detail: `The new node is linked after ${state.nodes[i - 1]?.value ?? 'the head'}.`,
			state: applied,
			focus: [newId],
		});
		return steps;
	}

	if (op.kind === 'delete') {
		const i = op.index ?? -1;
		const removed = state.nodes[i];
		const applied = applyOperation(spec, state, op);
		if (i === 0) {
			steps.push({
				title: `Remove the head ${removed?.value}`,
				detail: 'The head pointer moves to the next node, and the old head is unlinked in one step.',
				state: applied,
				focus: [],
			});
			return steps;
		}
		for (let k = 0; k < i; k++) {
			steps.push({
				title: `Follow pointer ${k}`,
				detail: `The walk moves toward the node before ${removed?.value}.`,
				state,
				focus: [state.nodes[k]!.id],
			});
		}
		steps.push({
			title: `Unlink ${removed?.value}`,
			detail: 'The previous node is pointed past the removed one.',
			state: applied,
			focus: [],
		});
		return steps;
	}

	// lookup
	if (op.index !== undefined) {
		for (let k = 0; k <= op.index && k < n; k++) {
			steps.push({
				title: `Follow pointer ${k}`,
				detail: k === 0 ? 'The head pointer reaches the first node.' : `One pointer is followed to reach node ${k}.`,
				state,
				focus: [state.nodes[k]!.id],
			});
		}
		return steps;
	}
	for (let k = 0; k < n; k++) {
		const node = state.nodes[k]!;
		steps.push({
			title: `Compare ${node.value}`,
			detail: node.value === op.value ? `Found ${op.value} at node ${k}.` : `${node.value} is not ${op.value}, so the walk moves on.`,
			state,
			focus: [node.id],
		});
		if (node.value === op.value) break;
	}
	return steps;
}

function hashSteps(spec: StructureSpec, state: HashState, op: Operation): StructureStep[] {
	const key = op.value ?? '';
	const b = bucketFor(spec, op);
	const chain = state.buckets[b] ?? [];
	const steps: StructureStep[] = [];
	const bucketId = `b${b}`;

	steps.push({
		title: `Hash ${key} to bucket ${b}`,
		detail: `The hash function turns ${key} into index ${b}, so the table goes straight to that bucket.`,
		state,
		focus: [bucketId],
	});

	for (let k = 0; k < chain.length; k++) {
		steps.push({
			title: `Compare ${chain[k]}`,
			detail: chain[k] === key ? `Found ${key} in the chain.` : `${chain[k]} is not ${key}, so the chain is walked on.`,
			state,
			focus: [`k${b}-${k}`],
		});
		if (chain[k] === key) break;
	}

	const applied = applyOperation(spec, state, op);
	if (op.kind === 'insert') {
		steps.push({
			title: `Add ${key} to bucket ${b}`,
			detail: chain.includes(key) ? 'The key is already there, so its value is overwritten.' : 'The key is appended to the chain in that bucket.',
			state: applied,
			focus: [`k${b}-${chain.length}`],
		});
	} else if (op.kind === 'delete') {
		steps.push({
			title: `Remove ${key}`,
			detail: chain.includes(key) ? 'The key is unlinked from the chain.' : 'The key is not in the chain, so nothing changes.',
			state: applied,
			focus: [bucketId],
		});
	} else {
		steps.push({
			title: chain.includes(key) ? `Found ${key}` : `Not in bucket ${b}`,
			detail: chain.includes(key) ? 'The chain held the key, so the lookup returns it.' : 'The chain did not hold the key, so the lookup returns nothing.',
			state,
			focus: [bucketId],
		});
	}
	return steps;
}

/**
 * The frames for one operation: the moves it makes, in order, each with the
 * state to draw and what to light up. An impossible operation has no frames.
 */
export function stepsFor(spec: StructureSpec, state: StructureState, op: Operation): StructureStep[] {
	if (!verdict(spec, state, op).valid) return [];
	if (state.kind === 'array') return arraySteps(spec, state, op);
	if (state.kind === 'linked-list') return listSteps(spec, state, op);
	return hashSteps(spec, state, op);
}

/** A frame of the play-through, with the operation and its verdict attached. */
export interface PlayFrame extends StructureStep {
	op: Operation;
	verdict: Verdict;
}

/**
 * Flatten a scripted sequence of operations into the frames Play mode walks. Each
 * operation contributes its own frames; an impossible one contributes a single
 * frame so its verdict is still shown rather than skipped.
 */
export function playFrames(spec: StructureSpec, initial: StructureState, ops: Operation[]): PlayFrame[] {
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
export function operationLabel(op: Operation, spec?: StructureSpec): string {
	const value = op.value ?? '';
	if (spec?.kind === 'hash-table') {
		if (op.kind === 'insert') return `Insert key ${value}`;
		if (op.kind === 'delete') return `Delete key ${value}`;
		return `Lookup key ${value}`;
	}
	if (op.kind === 'insert') {
		if (op.index === undefined) return `Append ${value}`;
		return `Insert ${value} at index ${op.index}`;
	}
	if (op.kind === 'delete') {
		return op.index !== undefined ? `Delete index ${op.index}` : `Delete ${value}`;
	}
	if (op.kind === 'move') {
		return `Move index ${op.from} to index ${op.index}`;
	}
	return op.index !== undefined ? `Lookup index ${op.index}` : `Lookup ${value}`;
}
