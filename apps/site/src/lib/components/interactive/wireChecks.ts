/**
 * The exercise checks. Each one is a small pure function over a board: it walks
 * the wiring from the fixed parts, finds the first thing that is missing or
 * wired to the wrong place, and returns a pass or a plain message that names it.
 * Never just "wrong": a failure says which part, which port, and which source it
 * should have come from, so the reader knows the one wire to fix.
 *
 * Pure, so the three checks are tested on their own and the board never has to
 * know what "correct" means.
 */
import {
	driverPartOf,
	partById,
	partOfPort,
	portById,
	type WireBoard,
	type WireResult,
} from './wireModel';

function pass(message: string): WireResult {
	return { pass: true, message };
}

function fail(message: string): WireResult {
	return { pass: false, message };
}

/**
 * The plain line for an input that nothing drives. A sink holds one input, so it
 * is named without its port, as "the sum output" rather than "the sum output's
 * input".
 */
function nothingDrives(board: WireBoard, portId: string): string {
	const part = partOfPort(board, portId)!;
	if (part.kind === 'sink') return `The ${part.label} is not connected to anything.`;
	const port = portById(board, portId)!;
	return `The ${part.label}'s ${port.label} is not connected to anything.`;
}

/** The first port in the list that nothing drives, or null when all are wired. */
function firstUnconnected(board: WireBoard, portIds: string[]): string | null {
	return portIds.find((id) => !driverPartOf(board, id)) ?? null;
}

/** Whether two lists hold the same part ids, order aside. */
function sameSet(a: string[], b: string[]): boolean {
	const x = [...a].sort();
	const y = [...b].sort();
	return x.length === y.length && x.every((v, i) => v === y[i]);
}

/**
 * The plain line when a part's inputs are not wired from the expected sources.
 * `expected` lists each input port and the part id that should drive it. With
 * `symmetric`, the sources may be swapped, which is right for a two-input part
 * that treats both operands alike, such as a gate or the two addends of a half
 * adder. Returns null when the wiring matches.
 */
function inputProblem(
	board: WireBoard,
	expected: [string, string][],
	symmetric: boolean,
): string | null {
	const actual = expected.map(([portId]) => driverPartOf(board, portId)?.id ?? '');
	const want = expected.map(([, partId]) => partId);
	const ok = symmetric ? sameSet(actual, want) : actual.every((v, i) => v === want[i]);
	if (ok) return null;

	for (let i = 0; i < expected.length; i++) {
		if (actual[i] === want[i]) continue;
		const [portId, sourceId] = expected[i]!;
		const part = partOfPort(board, portId)!;
		const source = partById(board, sourceId)!;
		const actualSource = actual[i] ? partById(board, actual[i]!) : undefined;
		if (!actualSource) return nothingDrives(board, portId);
		if (part.kind === 'sink') {
			return `The ${part.label} is wired to the ${actualSource.label}, but it should come from the ${source.label}.`;
		}
		const port = portById(board, portId)!;
		return `The ${part.label}'s ${port.label} is wired to the ${actualSource.label}, but it should come from the ${source.label}.`;
	}
	return null;
}

/**
 * A half adder: an XOR for the sum bit and an AND for the carry, both fed by the
 * same two input bits. The two outputs each take their one right source.
 */
export function halfAdderCheck(board: WireBoard): WireResult {
	const un = firstUnconnected(board, [
		'xor.A',
		'xor.B',
		'and.A',
		'and.B',
		'out-sum.in',
		'out-carry.in',
	]);
	if (un) return fail(nothingDrives(board, un));

	for (const gate of ['xor', 'and']) {
		const problem = inputProblem(
			board,
			[
				[`${gate}.A`, 'in-a'],
				[`${gate}.B`, 'in-b'],
			],
			true,
		);
		if (problem) return fail(problem);
	}

	const sum = inputProblem(board, [['out-sum.in', 'xor']], false);
	if (sum) return fail(sum);
	const carry = inputProblem(board, [['out-carry.in', 'and']], false);
	if (carry) return fail(carry);

	return pass(
		'That is a half adder. The XOR gives the sum bit, the AND gives the carry, and both read the same two inputs.',
	);
}

/**
 * A full adder from two half adders and an OR. The first half adder sums the two
 * bits; the second adds the carry-in to that sum; the OR passes on a carry from
 * either half adder.
 */
export function fullAdderCheck(board: WireBoard): WireResult {
	const un = firstUnconnected(board, [
		'ha1.a',
		'ha1.b',
		'ha2.sumIn',
		'ha2.carryIn',
		'or.a',
		'or.b',
		'out-sum.in',
		'out-cout.in',
	]);
	if (un) return fail(nothingDrives(board, un));

	const first = inputProblem(
		board,
		[
			['ha1.a', 'in-a'],
			['ha1.b', 'in-b'],
		],
		true,
	);
	if (first) return fail(first);

	const second = inputProblem(
		board,
		[
			['ha2.sumIn', 'ha1'],
			['ha2.carryIn', 'in-cin'],
		],
		false,
	);
	if (second) return fail(second);

	const orIn = inputProblem(
		board,
		[
			['or.a', 'ha1'],
			['or.b', 'ha2'],
		],
		true,
	);
	if (orIn) return fail(orIn);

	const sum = inputProblem(board, [['out-sum.in', 'ha2']], false);
	if (sum) return fail(sum);
	const cout = inputProblem(board, [['out-cout.in', 'or']], false);
	if (cout) return fail(cout);

	return pass(
		'That is a full adder. The first half adder sums the two bits, the second adds the carry-in to that sum, and the OR passes on a carry from either half adder.',
	);
}

/**
 * The ring buffer's index path. Each pointer counts messages ever; a mask turns
 * that count into a slot number; both slot numbers address the one slot array.
 */
export function ringPathCheck(board: WireBoard): WireResult {
	const un = firstUnconnected(board, [
		'wm.index',
		'rm.index',
		'slots.writeSlot',
		'slots.readSlot',
	]);
	if (un) return fail(nothingDrives(board, un));

	const writeIndex = inputProblem(board, [['wm.index', 'wp']], false);
	if (writeIndex) return fail(writeIndex);
	const readIndex = inputProblem(board, [['rm.index', 'rp']], false);
	if (readIndex) return fail(readIndex);
	const writeSlot = inputProblem(board, [['slots.writeSlot', 'wm']], false);
	if (writeSlot) return fail(writeSlot);
	const readSlot = inputProblem(board, [['slots.readSlot', 'rm']], false);
	if (readSlot) return fail(readSlot);

	return pass(
		'That is the index path. Each pointer counts messages ever, the mask turns that count into a slot number, and both slot numbers address the one array.',
	);
}
