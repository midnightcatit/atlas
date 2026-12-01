import { describe, expect, it } from 'vitest';
import { allModules, journeys, stack } from './index';

const moduleIds = new Set(allModules.map((m) => m.id));
const rungIds = new Set(stack.map((r) => r.id));

describe('journeys', () => {
	it('has the three journeys, with unique slugs and ids', () => {
		expect(journeys.length).toBeGreaterThanOrEqual(3);
		const slugs = journeys.map((j) => j.slug);
		const ids = journeys.map((j) => j.id);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('gives every journey a title, app line, lede, and steps', () => {
		for (const j of journeys) {
			expect(j.title.length).toBeGreaterThan(0);
			expect(j.app.length).toBeGreaterThan(0);
			expect(j.lede.length).toBeGreaterThan(0);
			expect(j.steps.length).toBeGreaterThanOrEqual(5);
		}
	});

	it('emphasises only rungs that exist in the stack', () => {
		for (const j of journeys) {
			expect(j.emphasizes.length).toBeGreaterThan(0);
			for (const rung of j.emphasizes) expect(rungIds.has(rung)).toBe(true);
		}
	});

	it('links only to modules that exist', () => {
		for (const j of journeys) {
			for (const id of j.modules) expect(moduleIds.has(id)).toBe(true);
		}
	});

	it('gives every step a positive latency', () => {
		for (const j of journeys) {
			for (const s of j.steps) expect(s.us).toBeGreaterThan(0);
		}
	});
});
