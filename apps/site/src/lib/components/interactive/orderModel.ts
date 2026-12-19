/**
 * The model behind the order-it exercise. A reader is handed a shuffled list of
 * stages and moves them into the right sequence, then checks the order against
 * the exercise's goal. The order is plain data, a list of stage ids, and every
 * change is a pure function from one order to the next, so the primitive only
 * draws the list and the check is a plain function over the same shape.
 *
 * The check names the mistake rather than calling it wrong. On a failed order it
 * finds the first slot that holds the wrong stage and says which stage is sitting
 * there too early and which stage belongs in its place, for example "the decode
 * stage comes before the fetch stage", so the reader is pointed at the pair to
 * fix and not left to guess.
 */

/** The outcome of an exercise check: a pass or fail and a plain message. */
export interface OrderResult {
	pass: boolean;
	message: string;
}

/** One stage the reader orders: a stable id and the text shown in the list. */
export interface OrderStage {
	id: string;
	label: string;
}

/** The check over a chosen order. */
export type OrderCheck = (chosen: readonly string[]) => OrderResult;

/** One exercise: what to order, the stages, and the one right order. */
export interface OrderExercise {
	id: string;
	/** The heading the figure shows above the list. */
	title: string;
	/** What to order, in one or two sentences. */
	goal: string;
	/** The word a wrong pair is named with, e.g. "stage". Empty when the labels carry it. */
	unit: string;
	/** Every stage in the exercise, in no particular order. */
	stages: OrderStage[];
	/** The one right order, as stage ids from first to last. */
	order: string[];
	/** The line shown when the reader gets it right. */
	pass: string;
	/** The check over a chosen order. A bound partial of `checkOrder`. */
	check: OrderCheck;
}

/** The stage with this id, in the exercise's stage list. */
export function stageById(exercise: OrderExercise, id: string): OrderStage | undefined {
	return exercise.stages.find((s) => s.id === id);
}

/** The text of a stage id, falling back to the id when it has no stage. */
function labelOf(exercise: OrderExercise, id: string): string {
	return stageById(exercise, id)?.label ?? id;
}

/** Whether two orders list the same ids in the same positions. */
export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * The first pair that is out of order in `chosen`, as the id of the stage that
 * sits too early and the id of the stage that belongs in its place. It scans from
 * the top, so it names the earliest mistake. Returns null when the order is right.
 *
 * At the first slot where `chosen` and `order` differ, the stage in `chosen` is
 * one that should come later, and the stage that belongs in that slot is further
 * down the list, so the two really are inverted.
 */
export function firstWrongPair(
	order: readonly string[],
	chosen: readonly string[],
): { early: string; late: string } | null {
	for (let i = 0; i < chosen.length; i++) {
		if (chosen[i] !== order[i]) {
			return { early: chosen[i]!, late: order[i]! };
		}
	}
	return null;
}

/**
 * Check a chosen order against the exercise. A list that is not one stage each
 * fails with a plain line; an order that is not the right one fails naming the
 * first pair out of order; the right order passes with the exercise's pass line.
 * Pure, so the exercises are tested on their own.
 */
export function checkOrder(exercise: OrderExercise, chosen: readonly string[]): OrderResult {
	if (chosen.length !== exercise.order.length || new Set(chosen).size !== chosen.length) {
		return { pass: false, message: 'List every stage exactly once, then check again.' };
	}
	const pair = firstWrongPair(exercise.order, chosen);
	if (!pair) return { pass: true, message: exercise.pass };
	const gap = exercise.unit ? ` ${exercise.unit}` : '';
	const early = labelOf(exercise, pair.early);
	const late = labelOf(exercise, pair.late);
	return {
		pass: false,
		message: `The ${early}${gap} comes before the ${late}${gap}, which is the wrong way round.`,
	};
}

/** Move the stage at index `from` to index `to`, sliding the rest. A new array. */
export function moveStage(order: readonly string[], from: number, to: number): string[] {
	const out = order.slice();
	if (from === to || from < 0 || from >= out.length) return out;
	const clampedTo = Math.max(0, Math.min(out.length - 1, to));
	const [item] = out.splice(from, 1);
	out.splice(clampedTo, 0, item!);
	return out;
}

/** A Fisher-Yates shuffle with a supplied random source. Returns a new array. */
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
	const out = items.slice();
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		const tmp = out[i]!;
		out[i] = out[j]!;
		out[j] = tmp;
	}
	return out;
}

/**
 * A shuffle of the stage ids that is never already the right order, so a fresh
 * exercise always has something to do. `random` defaults to Math.random; the two
 * entry points below fix it so the start order is stable across a render.
 */
export function shuffledOrder(
	exercise: OrderExercise,
	random: () => number = Math.random,
): string[] {
	const ids = exercise.stages.map((s) => s.id);
	for (let i = 0; i < 50; i++) {
		const out = shuffle(ids, random);
		if (!sameOrder(out, exercise.order)) return out;
	}
	const out = ids.slice();
	if (out.length >= 2) {
		const tmp = out[0]!;
		out[0] = out[1]!;
		out[1] = tmp;
	}
	return out;
}

/** A 32-bit hash of a string, so an exercise id seeds a stable shuffle. */
function hashSeed(text: string): number {
	let h = 2166136261;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

/** A small deterministic PRNG (mulberry32), so a seed gives the same sequence. */
function seededRandom(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * The starting order for an exercise, stable for the same exercise id. The server
 * render and the first client render therefore agree, so a static page does not
 * hydrate into a different list, and the list is never the right order already.
 */
export function startOrder(exercise: OrderExercise): string[] {
	return shuffledOrder(exercise, seededRandom(hashSeed(exercise.id)));
}
