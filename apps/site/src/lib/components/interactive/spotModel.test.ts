import { describe, expect, it } from 'vitest';
import { checkSpot, spotLineById, spotLineNumber, type SpotExercise } from './spotModel';

/** A small three-line exercise, so a right and a wrong pick are easy to read. */
function makeExercise(over: Partial<SpotExercise> = {}): SpotExercise {
	const exercise: SpotExercise = {
		id: 'test',
		title: 'Test',
		question: 'Which line is right?',
		lines: [
			{ id: 'a', text: 'first', why: 'first is not the one', nudge: 'try the middle' },
			{ id: 'b', text: 'second' },
			{ id: 'c', text: 'third', why: 'third is not the one', nudge: 'try the middle' },
		],
		answer: 'b',
		pass: 'That is the one.',
		check: () => ({ pass: true, picked: null, message: '' }),
		...over,
	};
	exercise.check = (picked) => checkSpot(exercise, picked);
	return exercise;
}

describe('checkSpot', () => {
	it('passes the answer with the pass line', () => {
		const result = checkSpot(makeExercise(), 'b');
		expect(result.pass).toBe(true);
		expect(result.message).toBe('That is the one.');
		expect(result.picked).toBe('b');
	});

	it('names why a wrong line is not the one, then nudges toward the right one', () => {
		const result = checkSpot(makeExercise(), 'a');
		expect(result.pass).toBe(false);
		expect(result.message).toContain('first is not the one');
		expect(result.message).toContain('try the middle');
	});

	it('fails a pick of nothing with a plain line', () => {
		const result = checkSpot(makeExercise(), null);
		expect(result.pass).toBe(false);
		expect(result.message).toMatch(/pick a line/i);
	});

	it('fails an id that is not a line, rather than passing it', () => {
		const result = checkSpot(makeExercise(), 'zzz');
		expect(result.pass).toBe(false);
		expect(result.message).toMatch(/not one of the lines/i);
	});

	it('falls back to a plain reason when a wrong line carries none', () => {
		const exercise = makeExercise({
			lines: [
				{ id: 'a', text: 'first' },
				{ id: 'b', text: 'second' },
			],
		});
		const result = checkSpot(exercise, 'a');
		expect(result.pass).toBe(false);
		expect(result.message.trim().length).toBeGreaterThan(0);
	});
});

describe('spotLineById', () => {
	it('finds a line by id and is undefined for one that is not there', () => {
		const exercise = makeExercise();
		expect(spotLineById(exercise, 'b')?.text).toBe('second');
		expect(spotLineById(exercise, 'zzz')).toBeUndefined();
	});
});

describe('spotLineNumber', () => {
	it('gives the one-based position of a line, and 0 when it is missing', () => {
		const exercise = makeExercise();
		expect(spotLineNumber(exercise, 'a')).toBe(1);
		expect(spotLineNumber(exercise, 'c')).toBe(3);
		expect(spotLineNumber(exercise, 'zzz')).toBe(0);
	});
});
