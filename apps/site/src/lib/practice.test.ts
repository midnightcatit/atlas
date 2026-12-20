import { describe, expect, it } from 'vitest';
import {
	answerQuiz,
	current,
	finish,
	gradeCheck,
	missesSession,
	next,
	pickItems,
	revealCheck,
	score,
	start,
	type PracticeItem,
	type PracticeState,
} from './practice';

/** A deterministic random source, so a draw is the same run to run. */
function seeded(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** A quiz item with three options, the first one right. */
function quiz(key: string, correct = 0): PracticeItem {
	return {
		key,
		kind: 'quiz',
		question: `Question ${key}`,
		answer: 'answer',
		options: ['right', 'wrong', 'also wrong'],
		correct,
		explain: 'because',
		hint: '',
		label: 'Module 01 · Test',
		href: '/test/one',
		track: 'test',
		trackLabel: 'Test',
	};
}

/** A self-check item. */
function check(key: string): PracticeItem {
	return {
		key,
		kind: 'check',
		question: `Question ${key}`,
		answer: 'the answer',
		options: [],
		correct: -1,
		explain: '',
		hint: '',
		label: 'Module 01 · Test',
		href: '/test/one',
		track: 'test',
		trackLabel: 'Test',
	};
}

/** A pool of `n` quiz items, keyed 0..n-1. */
function pool(n: number): PracticeItem[] {
	return Array.from({ length: n }, (_, i) => quiz(`q${i}`));
}

describe('pickItems', () => {
	it('draws exactly the length asked for', () => {
		expect(pickItems(pool(20), 10, seeded(1))).toHaveLength(10);
	});

	it('never repeats an item while a fresh one remains', () => {
		const keys = pickItems(pool(10), 10, seeded(7)).map((i) => i.key);
		expect(new Set(keys).size).toBe(10);
	});

	it('wraps when the scope is smaller than the length, but never back to back', () => {
		const keys = pickItems(pool(3), 12, seeded(3)).map((i) => i.key);
		expect(keys).toHaveLength(12);
		for (let i = 1; i < keys.length; i++) {
			expect(keys[i]).not.toBe(keys[i - 1]);
		}
	});

	it('returns nothing for an empty pool or a non-positive length', () => {
		expect(pickItems([], 10)).toEqual([]);
		expect(pickItems(pool(5), 0)).toEqual([]);
	});
});

describe('start', () => {
	it('opens in the asking phase with a full queue', () => {
		const state = start(pool(20), 10, seeded(1));
		expect(state.phase).toBe('asking');
		expect(state.queue).toHaveLength(10);
		expect(state.cursor).toBe(0);
		expect(current(state)?.key).toBe(state.queue[0]?.key);
	});

	it('is done at once when there is nothing to ask', () => {
		const state = start([], 10);
		expect(state.phase).toBe('done');
		expect(state.queue).toHaveLength(0);
	});
});

describe('answerQuiz, scoring and streak', () => {
	it('counts a right answer and extends the streak', () => {
		let state = start(pool(3), 3, seeded(1));
		state = answerQuiz(state, state.queue[0]!.correct);
		expect(state.lastCorrect).toBe(true);
		expect(score(state)).toEqual({ correct: 1, answered: 1, total: 3 });
		expect(state.streak).toBe(1);
		expect(state.best).toBe(1);
	});

	it('resets the streak on a miss and records the item once', () => {
		let state = start(pool(3), 3, seeded(1));
		state = answerQuiz(state, state.queue[0]!.correct);
		state = next(state);
		const missed = state.queue[1]!;
		state = answerQuiz(state, (missed.correct + 1) % missed.options.length);
		expect(state.lastCorrect).toBe(false);
		expect(state.streak).toBe(0);
		expect(state.best).toBe(1);
		expect(state.misses.map((m) => m.key)).toEqual([missed.key]);
		// A later miss of the same item does not list it twice.
		state = next(state);
		state = answerQuiz(state, missed.correct); // now right; no second miss
		expect(state.misses).toHaveLength(1);
	});

	it('ignores a second answer to the same quiz', () => {
		let state = start(pool(1), 1, seeded(1));
		state = answerQuiz(state, 0);
		const graded = state;
		state = answerQuiz(state, 1);
		expect(state).toBe(graded);
	});
});

describe('revealCheck and gradeCheck', () => {
	it('does not grade before the answer is revealed', () => {
		const state = start([check('c1')], 1, seeded(1));
		expect(gradeCheck(state, true)).toBe(state);
	});

	it('reveals, then grades right or wrong', () => {
		let state = start([check('c1')], 1, seeded(1));
		state = revealCheck(state);
		expect(state.revealed).toBe(true);
		state = gradeCheck(state, true);
		expect(state.phase).toBe('graded');
		expect(state.lastCorrect).toBe(true);
		expect(state.correct).toBe(1);
	});

	it('records a missed self-check in the misses', () => {
		let state = start([check('c1')], 1, seeded(1));
		state = gradeCheck(revealCheck(state), false);
		expect(state.misses.map((m) => m.key)).toEqual(['c1']);
	});
});

describe('next and finish', () => {
	it('advances and clears the answer for the next item', () => {
		let state = start(pool(2), 2, seeded(1));
		state = answerQuiz(state, state.queue[0]!.correct);
		state = next(state);
		expect(state.cursor).toBe(1);
		expect(state.phase).toBe('asking');
		expect(state.chosen).toBeNull();
		expect(state.revealed).toBe(false);
	});

	it('finishes after the last item', () => {
		let state = start(pool(1), 1, seeded(1));
		state = answerQuiz(state, state.queue[0]!.correct);
		state = next(state);
		expect(state.phase).toBe('done');
		expect(score(state)).toEqual({ correct: 1, answered: 1, total: 1 });
	});

	it('finish ends the session early and keeps the score so far', () => {
		let state = start(pool(5), 5, seeded(1));
		state = answerQuiz(state, state.queue[0]!.correct);
		state = next(state);
		state = finish(state);
		expect(state.phase).toBe('done');
		expect(state.correct).toBe(1);
		expect(state.queue).toHaveLength(5);
	});
});

describe('missesSession', () => {
	it('starts a fresh session over exactly the missed items', () => {
		let state = start(pool(4), 4, seeded(2));
		// Miss the first two, get the rest right.
		state = answerQuiz(state, (state.queue[0]!.correct + 1) % 3);
		state = next(state);
		state = answerQuiz(state, (state.queue[1]!.correct + 1) % 3);
		state = next(state);
		state = answerQuiz(state, state.queue[2]!.correct);
		state = next(state);
		state = answerQuiz(state, state.queue[3]!.correct);
		state = next(state);
		expect(state.phase).toBe('done');
		expect(state.misses).toHaveLength(2);

		const missState: PracticeState = missesSession(state, seeded(9));
		expect(missState.queue.map((m) => m.key).sort()).toEqual(
			state.misses.map((m) => m.key).sort(),
		);
		expect(missState.phase).toBe('asking');
		expect(missState.correct).toBe(0);
	});

	it('is empty when nothing was missed', () => {
		const state = start(pool(1), 1, seeded(1));
		expect(missesSession(state).phase).toBe('done');
	});
});
