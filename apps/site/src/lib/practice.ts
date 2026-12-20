import type { ReviewCheck } from './review-index';

/**
 * The session behind the practice drill: a scope of items, a fixed length, and
 * one item at a time, each answered, graded, and continued. It is plain data and
 * pure functions, so the whole flow (pick, answer, score, next, finish, and the
 * misses session) is decided here and a component only draws the result and
 * dispatches. That is what makes the drill testable on its own.
 *
 * An item is a ReviewCheck: a quiz (options, one correct, an explanation) or a
 * self-check (a question and an answer revealed on click). A quiz is answered by
 * picking an option; a self-check is revealed, then graded by the reader, who is
 * the only one who can say whether they had it.
 *
 * The rules:
 * - A session shows each item at most once while an unused alternative remains,
 *   so nothing repeats back to back. A scope smaller than the length wraps, but
 *   never into an immediate repeat.
 * - A right answer advances the count and the streak; a miss resets the streak
 *   and records the item once in the misses.
 * - The misses session is a fresh session over exactly the missed items.
 */

/** One item in a drill: the review item itself. */
export type PracticeItem = ReviewCheck;

/** Where the current item is: waiting, graded, or the session is over. */
export type PracticePhase = 'asking' | 'graded' | 'done';

/** The whole state of one drill session. */
export interface PracticeState {
	/** The items this session will ask, in order. */
	queue: PracticeItem[];
	/** The index of the current item in the queue. */
	cursor: number;
	phase: PracticePhase;
	/** The option the reader picked on a quiz, or null. */
	chosen: number | null;
	/** Whether a self-check's answer has been revealed. */
	revealed: boolean;
	/** Whether the last graded item was right. Meaningful only when graded. */
	lastCorrect: boolean;
	/** How many items were graded right. */
	correct: number;
	/** How many items were graded. */
	answered: number;
	/** The run of right answers ending at the current item. */
	streak: number;
	/** The longest streak in the session. */
	best: number;
	/** The items missed, each once, in the order first missed. */
	misses: PracticeItem[];
}

/** The score so far: right, graded, and the whole run. */
export interface PracticeScore {
	correct: number;
	answered: number;
	total: number;
}

/** A Fisher-Yates shuffle with a supplied random source. Returns a new array. */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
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
 * Pick `length` items from `items`, shuffling so the order varies run to run. An
 * item is not drawn again until every other item has been drawn once, so the
 * same item never repeats while a fresh one remains; when the scope is smaller
 * than the length the draw wraps, and a wrap never lands on the item just shown.
 * The random source is a parameter so a test can fix the sequence.
 */
export function pickItems(
	items: readonly PracticeItem[],
	length: number,
	random: () => number = Math.random,
): PracticeItem[] {
	const out: PracticeItem[] = [];
	if (items.length === 0 || length <= 0) return out;
	let bag: PracticeItem[] = [];
	while (out.length < length) {
		if (bag.length === 0) {
			bag = shuffle(items, random);
			const last = out[out.length - 1];
			if (last && bag.length > 1 && bag[0]!.key === last.key) {
				const swapAt = bag.findIndex((it) => it.key !== last.key);
				if (swapAt > 0) {
					const first = bag[0]!;
					bag[0] = bag[swapAt]!;
					bag[swapAt] = first;
				}
			}
		}
		out.push(bag.shift()!);
	}
	return out;
}

/** Begin a session over `items`, drawing `length` of them. Empty gives a done session. */
export function start(
	items: readonly PracticeItem[],
	length: number,
	random: () => number = Math.random,
): PracticeState {
	const queue = pickItems(items, length, random);
	return {
		queue,
		cursor: 0,
		phase: queue.length > 0 ? 'asking' : 'done',
		chosen: null,
		revealed: false,
		lastCorrect: false,
		correct: 0,
		answered: 0,
		streak: 0,
		best: 0,
		misses: [],
	};
}

/** The item on screen, or null when the session is done. */
export function current(state: PracticeState): PracticeItem | null {
	return state.queue[state.cursor] ?? null;
}

/** The score so far. */
export function score(state: PracticeState): PracticeScore {
	return { correct: state.correct, answered: state.answered, total: state.queue.length };
}

/** Apply an answer: update the counts, the streak, and the misses. */
function grade(state: PracticeState, correct: boolean): PracticeState {
	const item = current(state);
	const streak = correct ? state.streak + 1 : 0;
	const missed = !correct && item != null && !state.misses.some((m) => m.key === item.key);
	return {
		...state,
		phase: 'graded',
		lastCorrect: correct,
		correct: state.correct + (correct ? 1 : 0),
		answered: state.answered + 1,
		streak,
		best: Math.max(state.best, streak),
		misses: missed ? [...state.misses, item] : state.misses,
	};
}

/** Answer a quiz by option index. A no-op unless a quiz is waiting. */
export function answerQuiz(state: PracticeState, choice: number): PracticeState {
	const item = current(state);
	if (state.phase !== 'asking' || !item || item.kind !== 'quiz') return state;
	return grade({ ...state, chosen: choice }, choice === item.correct);
}

/** Reveal a self-check's answer. A no-op unless a self-check is waiting, unrevealed. */
export function revealCheck(state: PracticeState): PracticeState {
	const item = current(state);
	if (state.phase !== 'asking' || !item || item.kind !== 'check' || state.revealed) return state;
	return { ...state, revealed: true };
}

/** Grade a self-check. A no-op unless its answer is revealed. */
export function gradeCheck(state: PracticeState, correct: boolean): PracticeState {
	const item = current(state);
	if (state.phase !== 'asking' || !item || item.kind !== 'check' || !state.revealed) return state;
	return grade(state, correct);
}

/** Move to the next item, or finish the session when the queue is spent. */
export function next(state: PracticeState): PracticeState {
	if (state.phase !== 'graded') return state;
	const cursor = state.cursor + 1;
	if (cursor >= state.queue.length) return { ...state, phase: 'done' };
	return { ...state, cursor, phase: 'asking', chosen: null, revealed: false, lastCorrect: false };
}

/** End the session now, keeping the score so far. */
export function finish(state: PracticeState): PracticeState {
	return state.phase === 'done' ? state : { ...state, phase: 'done' };
}

/** A fresh session over exactly the items missed, in the order they were missed. */
export function missesSession(
	state: PracticeState,
	random: () => number = Math.random,
): PracticeState {
	return start(state.misses, state.misses.length, random);
}
