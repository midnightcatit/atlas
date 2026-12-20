import { describe, expect, it } from 'vitest';
import { SPOT_BACKTEST, SPOT_CLONE, SPOT_FALSE_SHARING, SPOT_TIER } from './spotExercises';
import { checkSpot, spotLineById, type SpotExercise } from './spotModel';

const EXERCISES: SpotExercise[] = [SPOT_BACKTEST, SPOT_FALSE_SHARING, SPOT_CLONE, SPOT_TIER];

describe('the spot-it exercises', () => {
	for (const exercise of EXERCISES) {
		describe(exercise.id, () => {
			it('has an answer that is one of its own lines', () => {
				expect(spotLineById(exercise, exercise.answer)).toBeTruthy();
			});

			it('gives every line a unique id and some text', () => {
				const ids = exercise.lines.map((l) => l.id);
				expect(new Set(ids).size).toBe(ids.length);
				for (const line of exercise.lines) expect(line.text.trim().length).toBeGreaterThan(0);
			});

			it('carries a question and a pass line worth reading', () => {
				expect(exercise.question.trim().length).toBeGreaterThan(10);
				expect(exercise.pass.trim().length).toBeGreaterThan(20);
			});

			it('passes its own answer', () => {
				const result = checkSpot(exercise, exercise.answer);
				expect(result.pass).toBe(true);
				expect(result.message).toBe(exercise.pass);
			});

			it('fails every other line, naming why it is not the one and nudging on', () => {
				for (const line of exercise.lines) {
					if (line.id === exercise.answer) continue;
					const result = checkSpot(exercise, line.id);
					expect(result.pass, `line ${line.id} should not pass`).toBe(false);
					// Every wrong line carries a reason and a nudge, so a wrong pick
					// never reads as a bare "wrong".
					expect(line.why?.trim().length ?? 0, `line ${line.id} has no why`).toBeGreaterThan(0);
					expect(line.nudge?.trim().length ?? 0, `line ${line.id} has no nudge`).toBeGreaterThan(0);
					expect(result.message).toContain(line.why!);
					expect(result.message).toContain(line.nudge!);
				}
			});

			it('has at least two plausible wrong lines to pick from', () => {
				expect(exercise.lines.length).toBeGreaterThanOrEqual(3);
			});
		});
	}
});
