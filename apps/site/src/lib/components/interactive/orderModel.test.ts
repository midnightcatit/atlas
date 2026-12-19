import { describe, expect, it } from 'vitest';
import {
	checkOrder,
	firstWrongPair,
	moveStage,
	sameOrder,
	shuffledOrder,
	startOrder,
	type OrderExercise,
} from './orderModel';

/** A small three-stage exercise, so a pair to name is easy to read. */
function makeExercise(over: Partial<OrderExercise> = {}): OrderExercise {
	const exercise: OrderExercise = {
		id: 'test',
		title: 'Test',
		goal: 'Put alpha, beta and gamma in order.',
		unit: 'stage',
		stages: [
			{ id: 'a', label: 'alpha' },
			{ id: 'b', label: 'beta' },
			{ id: 'c', label: 'gamma' },
		],
		order: ['a', 'b', 'c'],
		pass: 'That is the order.',
		check: () => ({ pass: true, message: '' }),
		...over,
	};
	exercise.check = (chosen) => checkOrder(exercise, chosen);
	return exercise;
}

describe('checkOrder', () => {
	it('passes the right order with the pass line', () => {
		const result = checkOrder(makeExercise(), ['a', 'b', 'c']);
		expect(result.pass).toBe(true);
		expect(result.message).toBe('That is the order.');
	});

	it('names the first pair out of order rather than saying wrong', () => {
		const result = checkOrder(makeExercise(), ['b', 'a', 'c']);
		expect(result.pass).toBe(false);
		expect(result.message).toMatch(/beta/);
		expect(result.message).toMatch(/alpha/);
		expect(result.message).toMatch(/comes before/);
	});

	it('names the earliest mistake, not a later one', () => {
		// beta is not first only: alpha is pushed to the end. The first pair is
		// beta before alpha, and that is what a reader is told to fix first.
		const result = checkOrder(makeExercise(), ['b', 'c', 'a']);
		expect(result.message).toMatch(/beta/);
		expect(result.message).toMatch(/alpha/);
		expect(result.message).not.toMatch(/gamma/);
	});

	it('fails a list that is not one stage each', () => {
		expect(checkOrder(makeExercise(), ['a', 'a']).pass).toBe(false);
		expect(checkOrder(makeExercise(), ['a', 'b']).pass).toBe(false);
	});

	it('drops the unit word cleanly when the exercise has none', () => {
		const result = checkOrder(makeExercise({ unit: '' }), ['b', 'a', 'c']);
		expect(result.pass).toBe(false);
		expect(result.message).not.toMatch(/  /);
		expect(result.message).toMatch(/beta comes before the alpha/);
	});
});

describe('firstWrongPair', () => {
	it('is null for the right order', () => {
		expect(firstWrongPair(['a', 'b', 'c'], ['a', 'b', 'c'])).toBeNull();
	});

	it('reads the first differing slot as a pair', () => {
		expect(firstWrongPair(['a', 'b', 'c'], ['c', 'a', 'b'])).toEqual({ early: 'c', late: 'a' });
	});
});

describe('moveStage', () => {
	it('moves a stage to a later slot, sliding the rest up', () => {
		expect(moveStage(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
	});

	it('moves a stage to an earlier slot', () => {
		expect(moveStage(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
	});

	it('returns the same order for a no-op or an out-of-range source', () => {
		expect(moveStage(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'b', 'c']);
		expect(moveStage(['a', 'b', 'c'], 9, 0)).toEqual(['a', 'b', 'c']);
	});
});

describe('shuffledOrder', () => {
	it('is a permutation of the stage ids and never the right order', () => {
		const exercise = makeExercise();
		const ids = exercise.stages.map((s) => s.id).sort();
		for (let i = 0; i < 200; i++) {
			const out = shuffledOrder(exercise);
			expect([...out].sort()).toEqual(ids);
			expect(sameOrder(out, exercise.order)).toBe(false);
		}
	});
});

describe('startOrder', () => {
	it('is stable for one exercise, so a static page hydrates to the same list', () => {
		const exercise = makeExercise();
		expect(startOrder(exercise)).toEqual(startOrder(exercise));
	});

	it('is a permutation and not already the right order', () => {
		const exercise = makeExercise();
		const out = startOrder(exercise);
		expect([...out].sort()).toEqual(['a', 'b', 'c']);
		expect(sameOrder(out, exercise.order)).toBe(false);
	});
});
