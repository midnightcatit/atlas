import { describe, expect, it } from 'vitest';
import { allModules, projects } from './index';

const moduleIds = new Set(allModules.map((m) => m.id));

describe('projects', () => {
	it('has unique slugs and ids', () => {
		const slugs = projects.map((p) => p.slug);
		const ids = projects.map((p) => p.id);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('gives every project a title, lede, and at least two module links', () => {
		for (const p of projects) {
			expect(p.title.length).toBeGreaterThan(0);
			expect(p.lede.length).toBeGreaterThan(0);
			expect(p.modules.length).toBeGreaterThanOrEqual(2);
		}
	});

	it('links only to modules that exist', () => {
		for (const p of projects) {
			for (const id of p.modules) expect(moduleIds.has(id)).toBe(true);
		}
	});
});
