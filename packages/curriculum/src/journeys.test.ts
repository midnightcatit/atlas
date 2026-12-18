import { describe, expect, it } from 'vitest';
import { allModules, journeys, stack } from './index';

const moduleIds = new Set(allModules.map((m) => m.id));
const rungIds = new Set(stack.map((r) => r.id));

describe('journeys', () => {
	it('has the journeys, with unique slugs and ids', () => {
		expect(journeys.length).toBeGreaterThanOrEqual(4);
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

	it('links every station in the click journey to a real module', () => {
		const click = journeys.find((j) => j.slug === 'click');
		expect(click, 'the click journey is missing').toBeTruthy();
		expect(click!.graph.nodes.length, 'the click journey has no stations').toBeGreaterThan(0);
		for (const node of click!.graph.nodes) {
			expect(node.module, `station ${node.id} names no module`).toBeTruthy();
			expect(
				moduleIds.has(node.module!),
				`station ${node.id} links module ${node.module}, which is not on the spine`,
			).toBe(true);
		}
	});
});
