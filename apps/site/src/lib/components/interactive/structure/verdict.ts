/**
 * The verdict core for the structure builder. Given a structure spec, the
 * current state, and an operation the reader is trying, it answers three
 * questions: is the operation possible, why, and what does it cost. It is pure
 * and knows nothing about the canvas, so the reasoning can be tested on its own,
 * the way the boolean minimiser and the waveform geometry are.
 *
 * The three structures are the ones a reader meets first: a contiguous array, a
 * singly linked list, and a hash table with chaining. The costs are the textbook
 * ones, and the `why` says which step in the layout produces the cost.
 */

export type StructureKind = 'array' | 'linked-list' | 'hash-table';

/** A contiguous array. `doubling` decides whether a full buffer can grow. */
export interface ArraySpec {
	kind: 'array';
	doubling: boolean;
}

/** A linked list. `tail` and `doubly` are the two pointers that change cost. */
export interface ListSpec {
	kind: 'linked-list';
	/** Whether the list keeps a direct pointer to its last node. */
	tail: boolean;
	/** Whether each node also points back to the previous node. */
	doubly: boolean;
}

/** A hash table with separate chaining. */
export interface HashSpec {
	kind: 'hash-table';
	/** The number of buckets. */
	buckets: number;
}

export type StructureSpec = ArraySpec | ListSpec | HashSpec;

/**
 * One slot of an array. The `id` is stable for the life of the value, so a
 * value that shifts from one index to another can be tracked and drawn moving
 * rather than reprinted in place. A frame in the middle of a shift carries a
 * `hole` item, an empty slot with no value, to stand for the gap that opens.
 */
export interface ArrayItem {
	id: string;
	value: string;
	/** True for a transient empty slot in an animation frame, never in a state. */
	hole?: boolean;
}

/** An array's state: the values in order, and the slots allocated for them. */
export interface ArrayState {
	kind: 'array';
	items: ArrayItem[];
	/** Allocated slots. Always at least `items.length`. */
	capacity: number;
}

export interface ListNode {
	id: string;
	value: string;
}

/** A linked list's state: the nodes from head to tail. */
export interface ListState {
	kind: 'linked-list';
	nodes: ListNode[];
}

/** A hash table's state: one chain of keys per bucket. */
export interface HashState {
	kind: 'hash-table';
	buckets: string[][];
}

export type StructureState = ArrayState | ListState | HashState;

export type OperationKind = 'insert' | 'delete' | 'lookup' | 'move';

/**
 * What the reader is trying to do. `index` is the position for an indexed
 * structure, `from` is the source of a move, and `bucket` pins a hash key to a
 * slot so a collision can be forced on purpose.
 */
export interface Operation {
	kind: OperationKind;
	value?: string;
	index?: number;
	from?: number;
	bucket?: number;
}

/** The answer: whether it is possible, why, and the cost. */
export interface Verdict {
	valid: boolean;
	why: string;
	cost: string;
}

const NOT_POSSIBLE = 'not possible';

/** A stable, deterministic hash: the sum of the character codes, mod buckets. */
export function hashKey(key: string, buckets: number): number {
	let sum = 0;
	for (let i = 0; i < key.length; i++) sum += key.charCodeAt(i);
	return ((sum % buckets) + buckets) % buckets;
}

function plural(n: number, word: string): string {
	return n === 1 ? word : `${word}s`;
}

function arrayVerdict(spec: ArraySpec, state: ArrayState, op: Operation): Verdict {
	const n = state.items.length;

	if (op.kind === 'insert') {
		const i = op.index ?? n;
		if (i < 0 || i > n) {
			return { valid: false, why: `Index ${i} is outside the array, which runs 0 to ${n}.`, cost: NOT_POSSIBLE };
		}
		if (n >= state.capacity && !spec.doubling) {
			return {
				valid: false,
				why: 'The buffer is full and this array does not grow, so there is nowhere to put the value.',
				cost: NOT_POSSIBLE,
			};
		}
		if (i === n) {
			if (n < state.capacity) {
				return {
					valid: true,
					why: 'There is a free slot at the end, so the value is written in place.',
					cost: 'O(1)',
				};
			}
			return {
				valid: true,
				why: 'The buffer is full, so it doubles and copies the values, then the new one is written.',
				cost: 'O(n) this append, O(1) amortized',
			};
		}
		return {
			valid: true,
			why: `Every value from index ${i} to the end shifts one slot right to open the gap.`,
			cost: 'O(n)',
		};
	}

	if (op.kind === 'delete') {
		const i = op.index ?? -1;
		if (i < 0 || i >= n) {
			return { valid: false, why: `There is no value at index ${i}.`, cost: NOT_POSSIBLE };
		}
		return {
			valid: true,
			why: `Every value after index ${i} shifts one slot left to close the gap.`,
			cost: 'O(n)',
		};
	}

	if (op.kind === 'move') {
		const from = op.from ?? -1;
		const to = op.index ?? -1;
		if (from < 0 || from >= n || to < 0 || to >= n) {
			return { valid: false, why: 'A move needs a source and a target that are both in the array.', cost: NOT_POSSIBLE };
		}
		if (from === to) {
			return { valid: true, why: 'The value is already in that slot, so nothing moves.', cost: 'O(1)' };
		}
		return {
			valid: true,
			why: `The values between index ${from} and ${to} shift one slot to make room, then the value is dropped in.`,
			cost: 'O(n)',
		};
	}

	// lookup
	if (op.index !== undefined) {
		if (op.index < 0 || op.index >= n) {
			return { valid: false, why: `Index ${op.index} is outside the array, which runs 0 to ${n - 1}.`, cost: NOT_POSSIBLE };
		}
		return {
			valid: true,
			why: 'The address is the start plus the index, so it is computed in one step.',
			cost: 'O(1)',
		};
	}
	return {
		valid: true,
		why: 'The value is not indexed, so the array is scanned from the front until it is found.',
		cost: 'O(n)',
	};
}

function listVerdict(spec: ListSpec, state: ListState, op: Operation): Verdict {
	const n = state.nodes.length;

	if (op.kind === 'insert') {
		const i = op.index ?? n;
		if (i < 0 || i > n) {
			return { valid: false, why: `Index ${i} is past the end of the list, which runs 0 to ${n}.`, cost: NOT_POSSIBLE };
		}
		if (i === 0) {
			return {
				valid: true,
				why: 'A new head is one pointer change: point the new node at the old head.',
				cost: 'O(1)',
			};
		}
		if (i === n) {
			if (spec.tail) {
				return {
					valid: true,
					why: 'The tail pointer reaches the last node directly, so the new node is linked in one step.',
					cost: 'O(1)',
				};
			}
			return {
				valid: true,
				why: 'There is no tail pointer, so the list is walked from the head to the last node first.',
				cost: 'O(n)',
			};
		}
		return {
			valid: true,
			why: `The list is walked from the head to node ${i - 1} to reach the spot to splice in.`,
			cost: 'O(n)',
		};
	}

	if (op.kind === 'delete') {
		const i = op.index ?? -1;
		if (i < 0 || i >= n) {
			return { valid: false, why: `There is no node at index ${i}.`, cost: NOT_POSSIBLE };
		}
		if (i === 0) {
			return { valid: true, why: 'Removing the head is one pointer change.', cost: 'O(1)' };
		}
		if (i === n - 1) {
			if (spec.doubly) {
				return {
					valid: true,
					why: 'The back-pointer reaches the previous node in one step, so the last node is unlinked.',
					cost: 'O(1)',
				};
			}
			return {
				valid: true,
				why: 'With no back-pointer, the list is walked to the node before the last to unlink it.',
				cost: 'O(n)',
			};
		}
		return {
			valid: true,
			why: `The list is walked to the node before index ${i} to unlink it.`,
			cost: 'O(n)',
		};
	}

	if (op.kind === 'move') {
		return { valid: false, why: 'A linked list is reordered by changing pointers, not by moving a value.', cost: NOT_POSSIBLE };
	}

	// lookup
	if (op.index !== undefined) {
		if (op.index < 0 || op.index >= n) {
			return { valid: false, why: `There is no node at index ${op.index}.`, cost: NOT_POSSIBLE };
		}
		if (op.index === 0) {
			return { valid: true, why: 'The head pointer reaches the first node in one step.', cost: 'O(1)' };
		}
		return {
			valid: true,
			why: `There is no random access, so ${op.index} ${plural(op.index, 'pointer')} are followed from the head.`,
			cost: 'O(n)',
		};
	}
	return {
		valid: true,
		why: 'The list is walked from the head, following one pointer per node, until the value is found.',
		cost: 'O(n)',
	};
}

function hashVerdict(spec: HashSpec, state: HashState, op: Operation): Verdict {
	const key = op.value ?? '';
	const b = op.bucket ?? hashKey(key, spec.buckets);
	if (b < 0 || b >= spec.buckets) {
		return { valid: false, why: `Bucket ${b} is outside the table, which runs 0 to ${spec.buckets - 1}.`, cost: NOT_POSSIBLE };
	}
	const chain = state.buckets[b] ?? [];
	const at = chain.indexOf(key);
	const present = at >= 0;

	if (op.kind === 'insert') {
		if (present) {
			return {
				valid: true,
				why: `The hash sends the key to bucket ${b}, where it already sits, so its value is overwritten.`,
				cost: 'O(1) average',
			};
		}
		const extra =
			chain.length > 0
				? ` Bucket ${b} already holds ${chain.length} ${plural(chain.length, 'key')}, so the chain is compared first.`
				: '';
		return {
			valid: true,
			why: `The hash sends the key to bucket ${b}, and it is added to that chain.${extra}`,
			cost: 'O(1) average',
		};
	}

	if (op.kind === 'delete') {
		if (!present) {
			return {
				valid: true,
				why: `The hash sends the key to bucket ${b}, and the chain there does not hold it, so there is nothing to remove.`,
				cost: 'O(1) average',
			};
		}
		return {
			valid: true,
			why: `The hash sends the key to bucket ${b}, and the chain there is unlinked.`,
			cost: 'O(1) average',
		};
	}

	if (op.kind === 'move') {
		return { valid: false, why: 'A hash table has no order to move a key along.', cost: NOT_POSSIBLE };
	}

	// lookup
	if (!present) {
		return {
			valid: true,
			why: `The hash sends the key to bucket ${b}, and the chain there does not hold it.`,
			cost: 'O(1) average',
		};
	}
	const comparisons = at + 1;
	return {
		valid: true,
		why: `The hash sends the key to bucket ${b}, then the chain is compared: ${comparisons} ${plural(comparisons, 'comparison')} to reach it.`,
		cost: 'O(1) average',
	};
}

/**
 * The verdict for one operation against one state. Pure: same inputs, same
 * answer, no canvas and no clock.
 */
export function verdict(spec: StructureSpec, state: StructureState, op: Operation): Verdict {
	if (spec.kind === 'array' && state.kind === 'array') return arrayVerdict(spec, state, op);
	if (spec.kind === 'linked-list' && state.kind === 'linked-list') return listVerdict(spec, state, op);
	if (spec.kind === 'hash-table' && state.kind === 'hash-table') return hashVerdict(spec, state, op);
	return { valid: false, why: 'The spec and the state are for different structures.', cost: NOT_POSSIBLE };
}
