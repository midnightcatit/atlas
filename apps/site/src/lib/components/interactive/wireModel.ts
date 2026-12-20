/**
 * The model behind the wire-it board. A small fixed set of parts sits on a board,
 * each part carries named input and output ports, and a reader draws a wire from
 * an output port to an input port and removes it again. The board is plain data:
 * the parts and a list of wires, and every wire is a pair of port ids. Each edit
 * is a pure function from one board to the next, so the primitive only draws the
 * board and an exercise check is a plain function over the same shape.
 *
 * A part is fixed in place, so the board holds no add or move: the only edits are
 * drawing a wire and removing one. The rules that decide whether a wire may be
 * drawn live here, in `canConnect`, and are stated in plain words rather than as
 * a silent no.
 */

/** Which way a port faces: an output drives a wire, an input receives one. */
export type PortRole = 'in' | 'out';

/** One named port on a part. Its id is unique across the whole board. */
export interface Port {
	id: string;
	/** Shown beside the port and named in a check message, e.g. "A input". */
	label: string;
	/** A shorter word for the board when `label` is long, e.g. "A". Falls back
	    to `label`. The message still uses the full label. */
	short?: string;
	role: PortRole;
}

/**
 * How a part reads on the board. A source drives a wire with no input of its own,
 * a sink receives one with no output, and a gate or block does the work between.
 * A sink is named without its port in a message, since it holds only one input.
 */
export type PartKind = 'source' | 'sink' | 'gate' | 'block';

/** One part on the board, fixed in place, with its ports. */
export interface Part {
	id: string;
	/** Shown on the part, for example "XOR gate" or "write pointer". */
	label: string;
	kind: PartKind;
	/** A short line under the label, for example "exclusive or". */
	detail?: string;
	/** Board column and row, with the top left at zero. */
	col: number;
	row: number;
	inputs: Port[];
	outputs: Port[];
}

/** One wire, from an output port id to an input port id. */
export interface Wire {
	id: string;
	from: string;
	to: string;
}

/** The board: the fixed parts and the wires drawn between them. */
export interface WireBoard {
	parts: Part[];
	wires: Wire[];
}

/** The outcome of an exercise check: a pass or fail and a plain message. */
export interface WireResult {
	pass: boolean;
	message: string;
}

/** Whether a wire may be drawn, and if not, why not, in plain words. */
export type Connection = { ok: true } | { ok: false; reason: string };

/** The check over a board. Pure, so it can be tested on its own. */
export type WireCheck = (board: WireBoard) => WireResult;

/**
 * One exercise: the goal to read, the fixed parts on the board, the intended
 * wiring, and the check. The parts are the board's data; the solution is the one
 * wiring the check accepts, kept so a test can lay it down and expect a pass.
 */
export interface WireExercise {
	id: string;
	title: string;
	/** What to wire, in one or two sentences. */
	goal: string;
	/** The parts on the board, fixed in place. */
	parts: Part[];
	/** The intended wiring, as [output port id, input port id] pairs. */
	solution: [string, string][];
	/** The check over a board. A pure predicate over the wiring. */
	check: WireCheck;
}

/** The part with this id, if any. */
export function partById(board: WireBoard, id: string): Part | undefined {
	return board.parts.find((p) => p.id === id);
}

/** The port with this id, if any. */
export function portById(board: WireBoard, id: string): Port | undefined {
	for (const part of board.parts) {
		const port = part.inputs.find((p) => p.id === id) ?? part.outputs.find((p) => p.id === id);
		if (port) return port;
	}
	return undefined;
}

/** The part that owns a port, if any. */
export function partOfPort(board: WireBoard, portId: string): Part | undefined {
	return board.parts.find(
		(p) => p.inputs.some((x) => x.id === portId) || p.outputs.some((x) => x.id === portId),
	);
}

/** The wire drawn into an input port, if any. */
export function wireInto(board: WireBoard, inputPortId: string): Wire | undefined {
	return board.wires.find((w) => w.to === inputPortId);
}

/** The output port driving an input port, if any. */
export function driverOf(board: WireBoard, inputPortId: string): Port | undefined {
	const wire = wireInto(board, inputPortId);
	return wire ? portById(board, wire.from) : undefined;
}

/** The part whose output drives an input port, if any. */
export function driverPartOf(board: WireBoard, inputPortId: string): Part | undefined {
	const wire = wireInto(board, inputPortId);
	return wire ? partOfPort(board, wire.from) : undefined;
}

/** Every input port with no wire driving it, in part order. */
export function unconnectedInputs(board: WireBoard): { part: Part; port: Port }[] {
	const out: { part: Part; port: Port }[] = [];
	for (const part of board.parts) {
		for (const port of part.inputs) {
			if (!wireInto(board, port.id)) out.push({ part, port });
		}
	}
	return out;
}

/**
 * Whether a wire may be drawn from `from` to `to`. A wire runs from an output to
 * an input on a different part, and an input holds one wire at a time. Each
 * refusal says what is wrong, so the board can pass the words straight on.
 */
export function canConnect(board: WireBoard, from: string, to: string): Connection {
	const fromPort = portById(board, from);
	const toPort = portById(board, to);
	if (!fromPort) return { ok: false, reason: 'That output is not on the board.' };
	if (!toPort) return { ok: false, reason: 'That input is not on the board.' };
	if (fromPort.role !== 'out') {
		return { ok: false, reason: 'A wire starts at an output port. Pick an output first.' };
	}
	if (toPort.role !== 'in') {
		return { ok: false, reason: 'A wire ends at an input port. Pick an input to finish it.' };
	}
	const fromPart = partOfPort(board, from);
	const toPart = partOfPort(board, to);
	if (fromPart && toPart && fromPart.id === toPart.id) {
		return { ok: false, reason: `${fromPart.label} cannot be wired to itself.` };
	}
	if (wireInto(board, to)) {
		return {
			ok: false,
			reason: 'That input already has a wire. Remove it first, then draw the new one.',
		};
	}
	return { ok: true };
}

/** A fresh wire id that no wire on the board already uses. */
export function nextWireId(board: WireBoard): string {
	const taken = new Set(board.wires.map((w) => w.id));
	let n = board.wires.length + 1;
	while (taken.has(`w${n}`)) n += 1;
	return `w${n}`;
}

/** Draw a wire. A wire the rules refuse leaves the board unchanged. */
export function addWire(board: WireBoard, from: string, to: string): WireBoard {
	if (!canConnect(board, from, to).ok) return board;
	return { ...board, wires: [...board.wires, { id: nextWireId(board), from, to }] };
}

/** Remove a wire. An unknown id leaves the board unchanged. */
export function removeWire(board: WireBoard, id: string): WireBoard {
	return { ...board, wires: board.wires.filter((w) => w.id !== id) };
}
