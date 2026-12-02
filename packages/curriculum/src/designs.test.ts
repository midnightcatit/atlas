import { describe, expect, it } from 'vitest';
import { allModules, designs } from './index';

const moduleIds = new Set(allModules.map((m) => m.id));

describe('designs', () => {
	it('has unique slugs and ids', () => {
		const slugs = designs.map((d) => d.slug);
		const ids = designs.map((d) => d.id);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('gives every design a title, lede, and at least two module links', () => {
		for (const d of designs) {
			expect(d.title.length).toBeGreaterThan(0);
			expect(d.lede.length).toBeGreaterThan(0);
			expect(d.modules.length).toBeGreaterThanOrEqual(2);
		}
	});

	it('links only to modules that exist', () => {
		for (const d of designs) {
			for (const id of d.modules) expect(moduleIds.has(id)).toBe(true);
		}
	});
});
