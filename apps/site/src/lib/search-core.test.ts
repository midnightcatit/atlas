import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { buildIndex, parseKey, searchDocs, stripMarkdown, tokenize } from './search-core';
import { buildSiteIndex, prepareDoc } from './search-source';

describe('tokenize', () => {
	it('lowercases and splits on everything that is not a letter or a digit', () => {
		expect(tokenize('Write-back cache, p99; two-phase commit.')).toEqual([
			'write',
			'back',
			'cache',
			'p99',
			'two',
			'phase',
			'commit',
		]);
	});

	it('returns nothing for a string with no words', () => {
		expect(tokenize('--- ... ---')).toEqual([]);
	});
});

describe('stripMarkdown', () => {
	it('drops a figure marker, which stands for a drawing and has no words', () => {
		expect(tokenize(stripMarkdown('before\n:::figure[clock-budget]\nafter'))).toEqual([
			'before',
			'after',
		]);
	});

	it('keeps the shown text of an inline term, the way the reader sees it', () => {
		const words = tokenize(
			stripMarkdown('The [[cache line]] sits by the [[lus|last-level cache]].'),
		);
		expect(words).toContain('cache');
		expect(words).toContain('line');
		expect(words).toContain('last');
		expect(words).not.toContain('lus');
	});

	it('keeps the body of a callout, since it is prose the reader reads', () => {
		const words = tokenize(stripMarkdown(':::plain[In plain terms]\nA latch holds one bit.\n:::'));
		expect(words).toContain('latch');
		expect(words).toContain('holds');
	});
});

describe('buildIndex and searchDocs', () => {
	const index = buildIndex([
		{
			key: 'a',
			body: '## Caches and locality\nA cache stores recently used data close to the core.',
			headings: [{ id: 'caches', text: 'Caches and locality' }],
		},
		{
			key: 'b',
			body: '## The queue\nA lock-free queue moves messages between threads without a lock.',
			headings: [{ id: 'queue', text: 'The queue' }],
		},
		{
			key: 'c',
			body: '## The latency gap\nThe memory hierarchy closes the latency gap with caches.',
			headings: [{ id: 'gap', text: 'The latency gap' }],
		},
	]);

	it('finds a document that carries every term of the query', () => {
		const hits = searchDocs(index, 'lock-free queue');
		expect(hits.map((h) => index.docs[h.doc]!.key)).toEqual(['b']);
	});

	it('ranks the document whose heading matches the query first', () => {
		const hits = searchDocs(index, 'caches');
		expect(index.docs[hits[0]!.doc]!.key).toBe('a');
	});

	it('matches a partial word of three letters or more', () => {
		const hits = searchDocs(index, 'hierar');
		expect(hits.map((h) => index.docs[h.doc]!.key)).toContain('c');
	});

	it('relaxes to the documents that carry any term when none carries them all', () => {
		const hits = searchDocs(index, 'cache nonexistentword');
		expect(hits.map((h) => index.docs[h.doc]!.key)).toContain('a');
	});

	it('returns no hits for an empty query or one that matches nothing', () => {
		expect(searchDocs(index, '   ')).toEqual([]);
		expect(searchDocs(index, 'zzzzzz')).toEqual([]);
	});

	it('ranks a document that repeats a term above one that mentions it once', () => {
		const repeated = buildIndex([
			{ key: 'once', body: 'A quorum is mentioned here once.', headings: [] },
			{
				key: 'many',
				body: 'A quorum. The quorum of replicas. What a quorum means. Quorum, quorum, quorum.',
				headings: [],
			},
		]);
		const hits = searchDocs(repeated, 'quorum');
		expect(repeated.docs[hits[0]!.doc]!.key).toBe('many');
	});

	it('does not trip over a term that collides with a built-in object key', () => {
		expect(searchDocs(index, 'constructor')).toEqual([]);
	});
});

describe('parseKey', () => {
	it('reads each kind of key', () => {
		expect(parseKey('m:08')).toEqual({ kind: 'module', id: '08' });
		expect(parseKey('d:url-shortener')).toEqual({ kind: 'design', id: 'url-shortener' });
		expect(parseKey('j:saas')).toEqual({ kind: 'journey', id: 'saas' });
		expect(parseKey('jc:saas:redis-cache')).toEqual({
			kind: 'concept',
			journey: 'saas',
			id: 'redis-cache',
		});
		expect(parseKey('b:url-shortener')).toEqual({ kind: 'project', id: 'url-shortener' });
	});

	it('rejects a key that names nothing', () => {
		expect(parseKey('')).toBeNull();
		expect(parseKey('x:thing')).toBeNull();
		expect(parseKey('m:')).toBeNull();
		expect(parseKey('m:08:extra')).toBeNull();
		expect(parseKey('jc:saas')).toBeNull();
	});
});

describe('search over the real content', () => {
	const contentDir = fileURLToPath(new URL('../content/', import.meta.url));

	it('finds a module by a phrase that appears only in its body', () => {
		const index = buildSiteIndex(contentDir);
		const hits = searchDocs(index, 'coherence protocol');
		expect(hits.length).toBeGreaterThan(0);
		expect(index.docs[hits[0]!.doc]!.key).toBe('m:12');
	});

	it('finds a design by a phrase that appears only in its body', () => {
		const index = buildSiteIndex(contentDir);
		const hits = searchDocs(index, 'vector clock');
		expect(hits.length).toBeGreaterThan(0);
		expect(index.docs[hits[0]!.doc]!.key).toBe('d:key-value-store');
	});

	it('reads a heading out of a real module for the deep link', () => {
		const raw = readFileSync(new URL('../content/12.md', import.meta.url), 'utf8');
		const index = buildIndex([prepareDoc('m:12', raw)]);
		const hits = searchDocs(index, 'associativity');
		expect(hits[0]!.headings.length).toBeGreaterThan(0);
		expect(index.docs[0]!.headings[hits[0]!.headings[0]!]!.text.length).toBeGreaterThan(0);
	});
});
