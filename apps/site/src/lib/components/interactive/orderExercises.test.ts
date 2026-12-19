import { describe, expect, it } from 'vitest';
import { ORDER_MEMORY, ORDER_PIPELINE, ORDER_PJRT } from './orderExercises';
import { checkOrder, moveStage, type OrderExercise } from './orderModel';

const EXERCISES: OrderExercise[] = [ORDER_PIPELINE, ORDER_MEMORY, ORDER_PJRT];

describe('the order-it exercises', () => {
	for (const exercise of EXERCISES) {
		describe(exercise.id, () => {
			it('has a right order that is a permutation of its stages', () => {
				const ids = exercise.stages.map((s) => s.id);
				expect(new Set(ids).size).toBe(ids.length);
				expect([...exercise.order].sort()).toEqual([...ids].sort());
				expect(exercise.order.length).toBeGreaterThan(1);
			});

			it('labels every stage and every id in the right order', () => {
				const ids = new Set(exercise.stages.map((s) => s.id));
				for (const id of exercise.order) expect(ids.has(id)).toBe(true);
				for (const stage of exercise.stages) expect(stage.label.trim().length).toBeGreaterThan(0);
			});

			it('passes its own right order', () => {
				expect(checkOrder(exercise, exercise.order).pass).toBe(true);
			});

			it('fails an order that swaps the first two stages, naming a real pair', () => {
				const swapped = moveStage(exercise.order, 0, 1);
				const result = checkOrder(exercise, swapped);
				expect(result.pass).toBe(false);
				const first = exercise.stages.find((s) => s.id === swapped[0])!;
				const second = exercise.stages.find((s) => s.id === exercise.order[0])!;
				expect(result.message).toContain(first.label);
				expect(result.message).toContain(second.label);
			});
		});
	}
});
