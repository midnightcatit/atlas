import { describe, expect, it } from 'vitest';
import { buildPracticeHub } from './practice-hub';
import { DESIGN_EXERCISES } from '$lib/components/interactive/designExercises';
import { ORDER_EXERCISES } from '$lib/components/interactive/orderExercises';
import { WIRE_EXERCISES } from '$lib/components/interactive/wireExercises';
import { SPOT_EXERCISES } from '$lib/components/interactive/spotExercises';

/** An admin sees every exercise, so the counts and links are the whole set. */
const viewer = { allowed: true, admin: true };

describe('buildPracticeHub', () => {
	it('counts each way from the exercise data, never a typed number', () => {
		const byId = Object.fromEntries(buildPracticeHub(viewer, 7).map((s) => [s.id, s]));
		expect(byId.drill!.count).toBe(7);
		expect(byId.build!.count).toBe(Object.keys(DESIGN_EXERCISES).length);
		expect(byId.order!.count).toBe(ORDER_EXERCISES.length);
		expect(byId.wire!.count).toBe(WIRE_EXERCISES.length);
		expect(byId.spot!.count).toBe(SPOT_EXERCISES.length);
	});

	it('links every order, wire and spot exercise to a module page', () => {
		const byId = Object.fromEntries(buildPracticeHub(viewer, 0).map((s) => [s.id, s]));
		for (const id of ['order', 'wire', 'spot'] as const) {
			const section = byId[id]!;
			expect(section.links.length, `${id} has an exercise with no link`).toBe(section.count);
			for (const link of section.links) {
				expect(link.href).toMatch(/^\/[a-z-]+\/[a-z-]+$/);
			}
		}
	});
});
