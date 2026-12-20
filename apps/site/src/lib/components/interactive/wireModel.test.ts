import { describe, expect, it } from 'vitest';
import {
	addWire,
	canConnect,
	driverPartOf,
	removeWire,
	unconnectedInputs,
	wireInto,
	type WireBoard,
} from './wireModel';
import { WIRE_HALF_ADDER } from './wireExercises';

/** The half adder's board, empty of wires. */
function board(): WireBoard {
	return { parts: WIRE_HALF_ADDER.parts, wires: [] };
}

describe('the wire model', () => {
	it('draws a wire from an output port to an input port', () => {
		const w = addWire(board(), 'in-a.out', 'xor.A');
		expect(w.wires).toHaveLength(1);
		expect(w.wires[0]).toMatchObject({ from: 'in-a.out', to: 'xor.A' });
	});

	it('lets one output fan out to two inputs', () => {
		let w = addWire(board(), 'in-a.out', 'xor.A');
		w = addWire(w, 'in-a.out', 'and.A');
		expect(w.wires).toHaveLength(2);
	});

	it('refuses a wire that starts at an input or ends at an output', () => {
		expect(canConnect(board(), 'xor.A', 'xor.B').ok).toBe(false);
		expect(canConnect(board(), 'in-a.out', 'in-b.out').ok).toBe(false);
		expect(addWire(board(), 'xor.A', 'xor.B').wires).toHaveLength(0);
		expect(addWire(board(), 'in-a.out', 'in-b.out').wires).toHaveLength(0);
	});

	it('refuses a part wired to itself', () => {
		const c = canConnect(board(), 'xor.S', 'xor.A');
		expect(c.ok).toBe(false);
		if (!c.ok) expect(c.reason).toMatch(/itself/i);
		expect(addWire(board(), 'xor.S', 'xor.A').wires).toHaveLength(0);
	});

	it('refuses a second wire into an input that already has one', () => {
		let w = addWire(board(), 'in-a.out', 'xor.A');
		const c = canConnect(w, 'in-b.out', 'xor.A');
		expect(c.ok).toBe(false);
		if (!c.ok) expect(c.reason).toMatch(/already has a wire/i);
		w = addWire(w, 'in-b.out', 'xor.A');
		expect(w.wires).toHaveLength(1);
	});

	it('reports the driver of an input and what is left unconnected', () => {
		let w = addWire(board(), 'in-a.out', 'xor.A');
		w = addWire(w, 'in-b.out', 'xor.B');
		expect(driverPartOf(w, 'xor.A')?.id).toBe('in-a');
		expect(wireInto(w, 'xor.B')?.from).toBe('in-b.out');
		const open = unconnectedInputs(w).map((u) => u.port.id);
		expect(open).toContain('and.A');
		expect(open).not.toContain('xor.A');
		expect(open).toContain('out-sum.in');
	});

	it('removes a wire by id and leaves unknown ids alone', () => {
		const w = addWire(board(), 'in-a.out', 'xor.A');
		expect(removeWire(w, w.wires[0]!.id).wires).toHaveLength(0);
		expect(removeWire(w, 'nope').wires).toHaveLength(1);
	});
});
