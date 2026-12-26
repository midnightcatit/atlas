import { describe, expect, it } from 'vitest';
import { searchSite } from './search';

/**
 * These run the whole pipeline: the Vite plugin builds the virtual index in
 * vitest, `searchSite` reads it, and each hit resolves to a real page through the
 * curriculum. They fail if the index, the keys, or the links ever drift apart.
 */
describe('searchSite', () => {
	it('finds a module by a phrase that appears only in its body, and links to it', () => {
		const hits = searchSite('coherence protocol');
		expect(hits.length).toBeGreaterThan(0);
		expect(hits[0]!.kind).toBe('Module');
		expect(hits[0]!.href).toContain('/foundations/memory-hierarchy');
	});

	it('resolves a design hit to its page', () => {
		const hits = searchSite('vector clock');
		expect(
			hits.some((h) => h.kind === 'Design' && h.href.startsWith('/design/key-value-store')),
		).toBe(true);
	});

	it('returns no hits for an empty query', () => {
		expect(searchSite('   ')).toEqual([]);
	});
});
