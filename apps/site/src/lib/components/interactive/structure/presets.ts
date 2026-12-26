/**
 * The three structures the builder ships with, as data. Each is a spec, a state
 * to start from, and a short script of operations Play mode walks. They are the
 * three the module on data structures teaches first: a dynamic array, a singly
 * linked list, and a hash table with a collision. The figure wrappers hand one
 * of these to the builder.
 */
import type { Operation, StructureSpec, StructureState } from './verdict';

export interface StructurePreset {
	id: string;
	title: string;
	lede: string;
	caption: string;
	spec: StructureSpec;
	initial: StructureState;
	/** The canonical operations Play mode steps through, in order. */
	play: Operation[];
}

/** A dynamic array: a full buffer that doubles, then a middle insert, then a lookup. */
export const ARRAY_PRESET: StructurePreset = {
	id: 'array',
	title: 'A dynamic array',
	lede: 'Append to a full buffer and watch it double, then insert in the middle and watch the tail shift. The cost of the same structure changes with the operation.',
	spec: { kind: 'array', doubling: true },
	initial: {
		kind: 'array',
		items: [
			{ id: 'a1', value: 'A' },
			{ id: 'a2', value: 'B' },
			{ id: 'a3', value: 'C' },
			{ id: 'a4', value: 'D' },
		],
		capacity: 4,
	},
	play: [
		{ kind: 'insert', value: 'E' },
		{ kind: 'insert', value: 'X', index: 1 },
		{ kind: 'lookup', index: 2 },
	],
	caption:
		'Appending to a full array is O(n) for that one call, because the buffer doubles and copies, but the cost spread over the appends before it is O(1) amortized. Inserting in the middle is O(n) every time, because everything after the gap shifts. Reading by index is O(1): the address is the start plus the index.',
};

/** A singly linked list: a tail insert that walks the list, then a head insert that does not. */
export const LIST_PRESET: StructurePreset = {
	id: 'list',
	title: 'A singly linked list',
	lede: 'Insert at the tail and the list is walked to the end first. Insert at the head and it is one pointer change. The difference is the missing tail pointer.',
	spec: { kind: 'linked-list', tail: false, doubly: false },
	initial: {
		kind: 'linked-list',
		nodes: [
			{ id: 'n1', value: 'A' },
			{ id: 'n2', value: 'B' },
			{ id: 'n3', value: 'C' },
		],
	},
	play: [
		{ kind: 'insert', value: 'D', index: 3 },
		{ kind: 'insert', value: 'Z', index: 0 },
	],
	caption:
		'A singly linked list keeps no pointer to its last node, so an insert at the tail walks the whole list first: O(n). An insert at the head is O(1), one pointer change. Turn on the tail pointer in Build mode and the tail insert becomes O(1) too, which is the trade the pointer buys.',
};

/** A hash table with a collision: a second key lands in an occupied bucket. */
export const HASH_PRESET: StructurePreset = {
	id: 'hash',
	title: 'A hash table with a collision',
	lede: 'Two keys hash to the same bucket, so the chain there is walked before the key is found. The lookup stays near constant on average, and the chain is the caveat.',
	spec: { kind: 'hash-table', buckets: 4 },
	initial: { kind: 'hash-table', buckets: [['cat'], [], ['dog'], []] },
	play: [
		{ kind: 'insert', value: 'owl' },
		{ kind: 'lookup', value: 'owl' },
	],
	caption:
		'The hash sends each key to a bucket in one step, so a lookup is O(1) on average. When two keys collide, the bucket holds a short chain and the lookup compares down it. Keep the chains short and the average holds; let them grow and the table degrades toward a list.',
};
