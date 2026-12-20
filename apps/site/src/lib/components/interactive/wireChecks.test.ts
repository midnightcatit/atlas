import { describe, expect, it } from 'vitest';
import {
	addWire,
	canConnect,
	removeWire,
	wireInto,
	type WireBoard,
	type WireExercise,
} from './wireModel';
import { WIRE_EXERCISES, WIRE_FULL_ADDER, WIRE_HALF_ADDER, WIRE_RING_PATH } from './wireExercises';

/** Lay a set of [output, input] pairs onto an exercise's board. */
function lay(exercise: WireExercise, pairs: [string, string][]): WireBoard {
	let board: WireBoard = { parts: exercise.parts, wires: [] };
	for (const [from, to] of pairs) board = addWire(board, from, to);
	return board;
}

/** The exercise's intended wiring, minus the wire into one input. */
function without(exercise: WireExercise, skipTo: string): WireBoard {
	return lay(
		exercise,
		exercise.solution.filter(([, to]) => to !== skipTo),
	);
}

describe('the wire-it exercises', () => {
	for (const exercise of WIRE_EXERCISES) {
		describe(exercise.id, () => {
			it('has a solution that only draws legal wires', () => {
				const board: WireBoard = { parts: exercise.parts, wires: [] };
				for (const [from, to] of exercise.solution) {
					expect(canConnect(board, from, to).ok, `${from} to ${to} is not legal`).toBe(true);
				}
			});

			it('passes its own intended wiring', () => {
				expect(exercise.check(lay(exercise, exercise.solution)).pass).toBe(true);
			});

			it('fails an empty board, naming something to connect', () => {
				const result = exercise.check(lay(exercise, []));
				expect(result.pass).toBe(false);
				expect(result.message).toMatch(/not connected|should come from/i);
			});
		});
	}
});

describe('the half adder check', () => {
	it('names the sum output when the XOR does not drive it', () => {
		let board = lay(WIRE_HALF_ADDER, WIRE_HALF_ADDER.solution);
		board = removeWire(board, wireInto(board, 'out-sum.in')!.id);
		board = addWire(board, 'and.C', 'out-sum.in');
		const result = WIRE_HALF_ADDER.check(board);
		expect(result.pass).toBe(false);
		expect(result.message).toMatch(/sum output/i);
		expect(result.message).toMatch(/AND gate/);
		expect(result.message).toMatch(/XOR gate/);
	});

	it('names the missing wire when one input is left off a gate', () => {
		const board = without(WIRE_HALF_ADDER, 'and.B');
		const result = WIRE_HALF_ADDER.check(board);
		expect(result.pass).toBe(false);
		expect(result.message).toBe("The AND gate's B input is not connected to anything.");
	});

	it('accepts a gate that takes its two inputs in the other order', () => {
		const swapped: [string, string][] = [
			['in-b.out', 'xor.A'],
			['in-a.out', 'xor.B'],
			['in-b.out', 'and.A'],
			['in-a.out', 'and.B'],
			['xor.S', 'out-sum.in'],
			['and.C', 'out-carry.in'],
		];
		expect(WIRE_HALF_ADDER.check(lay(WIRE_HALF_ADDER, swapped)).pass).toBe(true);
	});
});

describe('the full adder check', () => {
	it('names the second half adder carry input when it is left unconnected', () => {
		const board = without(WIRE_FULL_ADDER, 'ha2.carryIn');
		const result = WIRE_FULL_ADDER.check(board);
		expect(result.pass).toBe(false);
		expect(result.message).toBe(
			"The second half adder's carry input is not connected to anything.",
		);
	});

	it('names the wrong source when the second half adder inputs are swapped', () => {
		const swapped: [string, string][] = [
			['in-a.out', 'ha1.a'],
			['in-b.out', 'ha1.b'],
			['in-cin.out', 'ha2.sumIn'],
			['ha1.sum', 'ha2.carryIn'],
			['ha1.carry', 'or.a'],
			['ha2.carry', 'or.b'],
			['ha2.sum', 'out-sum.in'],
			['or.c', 'out-cout.in'],
		];
		const result = WIRE_FULL_ADDER.check(lay(WIRE_FULL_ADDER, swapped));
		expect(result.pass).toBe(false);
		expect(result.message).toMatch(/second half adder/i);
		expect(result.message).toMatch(/should come from/i);
	});
});

describe('the ring path check', () => {
	it('names the slot array input when a mask does not reach it', () => {
		const board = without(WIRE_RING_PATH, 'slots.writeSlot');
		const result = WIRE_RING_PATH.check(board);
		expect(result.pass).toBe(false);
		expect(result.message).toBe(
			"The slot array's write slot input is not connected to anything.",
		);
	});

	it('names the wrong pointer when the masks are crossed', () => {
		const crossed: [string, string][] = [
			['rp.count', 'wm.index'],
			['wp.count', 'rm.index'],
			['wm.slot', 'slots.writeSlot'],
			['rm.slot', 'slots.readSlot'],
		];
		const result = WIRE_RING_PATH.check(lay(WIRE_RING_PATH, crossed));
		expect(result.pass).toBe(false);
		expect(result.message).toMatch(/write mask/i);
		expect(result.message).toMatch(/write pointer/i);
	});

	it('fails when a pointer drives the slot array without its mask', () => {
		const board = lay(WIRE_RING_PATH, [
			['wp.count', 'wm.index'],
			['rp.count', 'rm.index'],
			['wp.count', 'slots.writeSlot'],
			['rm.slot', 'slots.readSlot'],
		]);
		const result = WIRE_RING_PATH.check(board);
		expect(result.pass).toBe(false);
		expect(result.message).toMatch(/write slot input/i);
		expect(result.message).toMatch(/write mask/i);
	});
});
