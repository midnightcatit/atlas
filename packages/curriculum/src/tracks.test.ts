import { describe, expect, it } from 'vitest';
import { allModules, findModule, neighbours, tracks } from './index';

describe('curriculum spine', () => {
	it('orders tracks by index starting at zero', () => {
		expect(tracks.map((t) => t.index)).toEqual(tracks.map((_, i) => i));
	});

	it('orders modules by a strictly increasing numeric id', () => {
		const ids = allModules.map((m) => Number(m.id));
		expect([...ids].sort((a, b) => a - b)).toEqual(ids);
		expect(new Set(ids).size).toBe(ids.length);
		expect(ids.every((n) => Number.isInteger(n))).toBe(true);
	});

	it('gives every module a slug, summary, and quant lens', () => {
		for (const m of allModules) {
			expect(m.slug).toMatch(/^[a-z0-9-]+$/);
			expect(m.summary.length).toBeGreaterThan(0);
			expect(m.quantLens.length).toBeGreaterThan(0);
		}
	});

	it('gives every module a unique slug', () => {
		const slugs = allModules.map((m) => m.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
	});

	it('links neighbours across track boundaries', () => {
		const first = allModules[0]!;
		expect(first.id).toBe('00');
		expect(neighbours(first.id).prev).toBeNull();
		expect(neighbours(first.id).next?.id).toBe('01');
		// The on-ramp ends at 05, and the spine picks up at 06, bits and gates.
		expect(neighbours('05').prev?.id).toBe('04');
		expect(neighbours('05').next?.id).toBe('06');
		expect(neighbours('06').prev?.id).toBe('05');
		expect(neighbours('06').next?.id).toBe('07');
		const last = allModules[allModules.length - 1]!;
		expect(last.id).toBe('77');
		expect(neighbours(last.id).next).toBeNull();
	});

	it('finds a module by id or by slug', () => {
		expect(findModule('00')?.slug).toBe('what-a-computer-does');
		expect(findModule('what-a-computer-does')?.id).toBe('00');
		expect(findModule('06')?.slug).toBe('bits-and-gates');
		expect(findModule('bits-and-gates')?.id).toBe('06');
		expect(findModule('nope')).toBeUndefined();
	});
});
