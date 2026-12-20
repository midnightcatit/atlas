/**
 * The wire-it exercises. Each one is a small board of fixed parts, the one
 * wiring the check accepts, and a goal in a sentence. The parts are real: a
 * half adder is an XOR and an AND, a full adder is two half adders and an OR,
 * and the ring path is two counters, two masks and the slot array.
 *
 * Each port carries a full name for the check messages and a short word for the
 * board, so a part stays legible in a narrow column. The board data lives here,
 * beside the primitive that draws it, and a figure component places each
 * exercise in the module it belongs to.
 */
import { fullAdderCheck, halfAdderCheck, ringPathCheck } from './wireChecks';
import type { WireExercise } from './wireModel';

/** A half adder: the XOR gives the sum bit, the AND gives the carry. */
export const WIRE_HALF_ADDER: WireExercise = {
	id: 'half-adder',
	title: 'Wire a half adder',
	goal: 'A half adder adds two bits and gives a sum and a carry. Wire the XOR for the sum bit and the AND for the carry, and feed both gates from the same two inputs.',
	parts: [
		{
			id: 'in-a',
			label: 'A input',
			kind: 'source',
			detail: 'one bit',
			col: 0,
			row: 0,
			inputs: [],
			outputs: [{ id: 'in-a.out', label: 'out', short: 'out', role: 'out' }],
		},
		{
			id: 'in-b',
			label: 'B input',
			kind: 'source',
			detail: 'one bit',
			col: 0,
			row: 1,
			inputs: [],
			outputs: [{ id: 'in-b.out', label: 'out', short: 'out', role: 'out' }],
		},
		{
			id: 'xor',
			label: 'XOR gate',
			kind: 'gate',
			detail: 'exclusive or',
			col: 1,
			row: 0,
			inputs: [
				{ id: 'xor.A', label: 'A input', short: 'A', role: 'in' },
				{ id: 'xor.B', label: 'B input', short: 'B', role: 'in' },
			],
			outputs: [{ id: 'xor.S', label: 'sum output', short: 'sum', role: 'out' }],
		},
		{
			id: 'and',
			label: 'AND gate',
			kind: 'gate',
			detail: 'both inputs',
			col: 1,
			row: 1,
			inputs: [
				{ id: 'and.A', label: 'A input', short: 'A', role: 'in' },
				{ id: 'and.B', label: 'B input', short: 'B', role: 'in' },
			],
			outputs: [{ id: 'and.C', label: 'carry output', short: 'carry', role: 'out' }],
		},
		{
			id: 'out-sum',
			label: 'sum output',
			kind: 'sink',
			detail: 'the sum bit',
			col: 2,
			row: 0,
			inputs: [{ id: 'out-sum.in', label: 'input', short: 'in', role: 'in' }],
			outputs: [],
		},
		{
			id: 'out-carry',
			label: 'carry output',
			kind: 'sink',
			detail: 'the carry bit',
			col: 2,
			row: 1,
			inputs: [{ id: 'out-carry.in', label: 'input', short: 'in', role: 'in' }],
			outputs: [],
		},
	],
	solution: [
		['in-a.out', 'xor.A'],
		['in-b.out', 'xor.B'],
		['in-a.out', 'and.A'],
		['in-b.out', 'and.B'],
		['xor.S', 'out-sum.in'],
		['and.C', 'out-carry.in'],
	],
	check: halfAdderCheck,
};

/**
 * A full adder from two half adders and an OR. The parts flow left to right so
 * every wire runs from one column to the next and none crosses a part.
 */
export const WIRE_FULL_ADDER: WireExercise = {
	id: 'full-adder',
	title: 'Wire a full adder',
	goal: 'A full adder adds two bits plus a carry-in. Build it from two half adders and an OR: the first half adder combines the two bits, the second adds the carry-in to that sum, and the OR passes on a carry from either half adder.',
	parts: [
		{
			id: 'in-a',
			label: 'A input',
			kind: 'source',
			detail: 'one bit',
			col: 0,
			row: 0,
			inputs: [],
			outputs: [{ id: 'in-a.out', label: 'out', short: 'out', role: 'out' }],
		},
		{
			id: 'in-b',
			label: 'B input',
			kind: 'source',
			detail: 'one bit',
			col: 0,
			row: 1,
			inputs: [],
			outputs: [{ id: 'in-b.out', label: 'out', short: 'out', role: 'out' }],
		},
		{
			id: 'in-cin',
			label: 'carry-in',
			kind: 'source',
			detail: 'the carry in',
			col: 0,
			row: 3,
			inputs: [],
			outputs: [{ id: 'in-cin.out', label: 'out', short: 'out', role: 'out' }],
		},
		{
			id: 'ha1',
			label: 'first half adder',
			kind: 'block',
			detail: 'adds the two bits',
			col: 1,
			row: 0,
			inputs: [
				{ id: 'ha1.a', label: 'A input', short: 'A', role: 'in' },
				{ id: 'ha1.b', label: 'B input', short: 'B', role: 'in' },
			],
			outputs: [
				{ id: 'ha1.sum', label: 'sum output', short: 'sum', role: 'out' },
				{ id: 'ha1.carry', label: 'carry output', short: 'carry', role: 'out' },
			],
		},
		{
			id: 'ha2',
			label: 'second half adder',
			kind: 'block',
			detail: 'adds the carry-in',
			col: 2,
			row: 2,
			inputs: [
				{ id: 'ha2.sumIn', label: 'sum input', short: 'sum', role: 'in' },
				{ id: 'ha2.carryIn', label: 'carry input', short: 'cin', role: 'in' },
			],
			outputs: [
				{ id: 'ha2.sum', label: 'sum output', short: 'sum', role: 'out' },
				{ id: 'ha2.carry', label: 'carry output', short: 'carry', role: 'out' },
			],
		},
		{
			id: 'or',
			label: 'OR gate',
			kind: 'gate',
			detail: 'either carry',
			col: 3,
			row: 1,
			inputs: [
				{ id: 'or.a', label: 'A input', short: 'A', role: 'in' },
				{ id: 'or.b', label: 'B input', short: 'B', role: 'in' },
			],
			outputs: [{ id: 'or.c', label: 'carry output', short: 'carry', role: 'out' }],
		},
		{
			id: 'out-sum',
			label: 'sum output',
			kind: 'sink',
			detail: 'the sum bit',
			col: 3,
			row: 2,
			inputs: [{ id: 'out-sum.in', label: 'input', short: 'in', role: 'in' }],
			outputs: [],
		},
		{
			id: 'out-cout',
			label: 'carry-out',
			kind: 'sink',
			detail: 'the carry out',
			col: 4,
			row: 1,
			inputs: [{ id: 'out-cout.in', label: 'input', short: 'in', role: 'in' }],
			outputs: [],
		},
	],
	solution: [
		['in-a.out', 'ha1.a'],
		['in-b.out', 'ha1.b'],
		['ha1.sum', 'ha2.sumIn'],
		['in-cin.out', 'ha2.carryIn'],
		['ha1.carry', 'or.a'],
		['ha2.carry', 'or.b'],
		['ha2.sum', 'out-sum.in'],
		['or.c', 'out-cout.in'],
	],
	check: fullAdderCheck,
};

/** The ring buffer's index path, in the low-latency track's own terms. */
export const WIRE_RING_PATH: WireExercise = {
	id: 'ring-path',
	title: 'Wire the ring buffer index path',
	goal: 'In a lock-free ring buffer the write and read pointers are counters that run past the array. Wire each pointer through a mask to a slot number, and feed both slot numbers to the one slot array.',
	parts: [
		{
			id: 'wp',
			label: 'write pointer',
			kind: 'block',
			detail: 'counts messages ever',
			col: 0,
			row: 0,
			inputs: [],
			outputs: [{ id: 'wp.count', label: 'count', short: 'count', role: 'out' }],
		},
		{
			id: 'rp',
			label: 'read pointer',
			kind: 'block',
			detail: 'counts messages ever',
			col: 0,
			row: 1,
			inputs: [],
			outputs: [{ id: 'rp.count', label: 'count', short: 'count', role: 'out' }],
		},
		{
			id: 'wm',
			label: 'write mask',
			kind: 'block',
			detail: 'index & (N - 1)',
			col: 1,
			row: 0,
			inputs: [{ id: 'wm.index', label: 'index input', short: 'index', role: 'in' }],
			outputs: [{ id: 'wm.slot', label: 'slot output', short: 'slot', role: 'out' }],
		},
		{
			id: 'rm',
			label: 'read mask',
			kind: 'block',
			detail: 'index & (N - 1)',
			col: 1,
			row: 1,
			inputs: [{ id: 'rm.index', label: 'index input', short: 'index', role: 'in' }],
			outputs: [{ id: 'rm.slot', label: 'slot output', short: 'slot', role: 'out' }],
		},
		{
			id: 'slots',
			label: 'slot array',
			kind: 'block',
			detail: 'N slots',
			col: 2,
			row: 0,
			inputs: [
				{ id: 'slots.writeSlot', label: 'write slot input', short: 'write', role: 'in' },
				{ id: 'slots.readSlot', label: 'read slot input', short: 'read', role: 'in' },
			],
			outputs: [{ id: 'slots.data', label: 'data output', short: 'data', role: 'out' }],
		},
	],
	solution: [
		['wp.count', 'wm.index'],
		['rp.count', 'rm.index'],
		['wm.slot', 'slots.writeSlot'],
		['rm.slot', 'slots.readSlot'],
	],
	check: ringPathCheck,
};

/** Every wire-it exercise, in the order the modules teach them. */
export const WIRE_EXERCISES: WireExercise[] = [
	WIRE_HALF_ADDER,
	WIRE_FULL_ADDER,
	WIRE_RING_PATH,
];
