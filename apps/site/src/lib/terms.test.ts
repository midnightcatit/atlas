import { describe, expect, it } from 'vitest';
import { GLOSSARY } from './glossary';
import { parseFrontmatter } from './frontmatter';
import {
	applyTermFilters,
	countProseWords,
	deriveTier,
	emptyTermState,
	FUNDAMENTAL_TERMS,
	isCrossRef,
	PANEL_WORD_BUDGET,
	sectionKeyFor,
	splitTermBody,
	termFacetValues,
	termSections,
	TIER_SECTIONS,
	KIND_VALUES,
	type TermRow,
} from './terms';
import { TERM_METADATA } from './term-metadata';

/**
 * Every term page under content/terms, read the same eager way the content
 * pipeline reads them. The directory may be empty while the first batch is
 * written, so every guard below is written to pass on an empty set.
 */
const files = import.meta.glob('../content/terms/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

function slugOf(path: string): string {
	return path.slice(path.lastIndexOf('/') + 1).replace(/\.md$/, '');
}

/** Resolve a page slug to the glossary key it names, or null when it names none. */
function keyForSlug(slug: string): string | null {
	const lower = slug.trim().toLowerCase();
	if (lower in GLOSSARY) return lower;
	const spaced = lower.replace(/-/g, ' ');
	if (spaced in GLOSSARY) return spaced;
	return null;
}

const pages = Object.entries(files).map(([path, raw]) => {
	const { meta, body } = parseFrontmatter(raw);
	return { path, slug: slugOf(path), meta, body };
});

const KNOWN_TIERS = ['deep', 'working'];
const KNOWN_KINDS = new Set<string>(KIND_VALUES);

describe('term pages', () => {
	it('reads the directory, and passes on an empty one', () => {
		expect(Array.isArray(pages)).toBe(true);
	});

	it('has no orphan page: every page names a glossary term', () => {
		const orphans = pages.filter((p) => !keyForSlug(p.slug)).map((p) => p.path);
		expect(orphans, `term pages with no glossary entry:\n${orphans.join('\n')}`).toEqual([]);
	});

	it('honours the front-matter contract', () => {
		const problems: string[] = [];
		for (const p of pages) {
			if (!KNOWN_TIERS.includes(p.meta.tier ?? '')) {
				problems.push(`${p.slug}: tier must be one of ${KNOWN_TIERS.join(', ')}`);
			}
			if (p.meta.domain !== undefined && !p.meta.domain.trim()) {
				problems.push(`${p.slug}: domain is present but empty`);
			}
			if (p.meta.kind !== undefined && !KNOWN_KINDS.has(p.meta.kind)) {
				problems.push(`${p.slug}: unknown kind "${p.meta.kind}"`);
			}
			if (!/^\d{4}-\d{2}-\d{2}$/.test(p.meta.last_reviewed ?? '')) {
				problems.push(`${p.slug}: last_reviewed must be a YYYY-MM-DD date`);
			}
			if (p.meta.tier === 'deep' && (p.meta.references?.length ?? 0) === 0) {
				problems.push(`${p.slug}: a deep page needs at least one reference`);
			}
		}
		expect(problems, problems.join('\n')).toEqual([]);
	});

	it('carries the minimum sections for its tier', () => {
		const problems: string[] = [];
		for (const p of pages) {
			const tier = p.meta.tier === 'deep' ? 'deep' : 'working';
			const sections = termSections(p.body);
			for (const key of TIER_SECTIONS[tier]) {
				if (!sections[key]?.trim()) {
					problems.push(`${p.slug}: a ${tier} page needs the "${key}" section`);
				}
			}
		}
		expect(problems, problems.join('\n')).toEqual([]);
	});

	it('keeps every panel within the word budget', () => {
		const problems: string[] = [];
		for (const p of pages) {
			for (const { title, md } of splitTermBody(p.body)) {
				const words = countProseWords(md);
				if (words > PANEL_WORD_BUDGET) {
					problems.push(`${p.slug} / "${title}": ${words} words (budget ${PANEL_WORD_BUDGET})`);
				}
			}
		}
		expect(problems, problems.join('\n')).toEqual([]);
	});

	it('gives every foundational term a page, once any page exists', () => {
		// The tier floor. It waits for the first batch: while the directory is empty
		// there is nothing authored to be missing. Once a page exists, every term the
		// research decision marks foundational must have one.
		if (pages.length === 0) return;
		const have = new Set(pages.map((p) => keyForSlug(p.slug)).filter(Boolean) as string[]);
		const missing = FUNDAMENTAL_TERMS.filter((key) => !have.has(key));
		expect(missing, `foundational terms with no page:\n${missing.join('\n')}`).toEqual([]);
	});
});

describe('tier rule', () => {
	it('treats a cross-reference as a stub', () => {
		expect(isCrossRef('See finite state machine.')).toBe(true);
		expect(deriveTier(9, 9, true)).toBe('stub');
	});

	it('promotes a heavily used and depended-on term to foundational', () => {
		expect(deriveTier(2, 3, false)).toBe('deep');
		expect(deriveTier(1, 5, false)).toBe('deep');
	});

	it('keeps a lightly used term a stub', () => {
		expect(deriveTier(1, 1, false)).toBe('stub');
		expect(deriveTier(0, 0, false)).toBe('stub');
	});

	it('makes a used or depended-on term working', () => {
		expect(deriveTier(2, 0, false)).toBe('working');
		expect(deriveTier(1, 2, false)).toBe('working');
	});
});

describe('section matching', () => {
	it('maps the canonical headings to their keys', () => {
		expect(sectionKeyFor('In plain terms')).toBe('plain');
		expect(sectionKeyFor('A concrete example')).toBe('example');
		expect(sectionKeyFor('Where you meet it')).toBe('where');
		expect(sectionKeyFor('What people get wrong')).toBe('wrong');
		expect(sectionKeyFor('The first principle')).toBe('firstPrinciple');
	});

	it('splits a body into sections and drops the intro', () => {
		const body =
			'Intro line.\n\n## In plain terms\nA plain sentence.\n\n## A concrete example\nAn example.';
		const sections = termSections(body);
		expect(sections.plain).toContain('A plain sentence.');
		expect(sections.example).toContain('An example.');
	});

	it('counts prose words but not code, directives, or term markup', () => {
		const text = ':::plain[Title]\n`code` [[cache line]] four words here\n:::';
		// The `:::plain` line and the code are dropped; the term markup becomes its label.
		expect(countProseWords(text)).toBe(5);
	});
});

describe('term filters', () => {
	const row = (over: Partial<TermRow>): TermRow => ({
		key: 'x',
		term: 'X',
		definition: 'A thing.',
		tier: 'stub',
		domain: null,
		platform: null,
		kind: null,
		usedIn: 0,
		inDegree: 0,
		hasPage: false,
		slug: null,
		...over,
	});

	const rows: TermRow[] = [
		row({ key: 'cache', term: 'Cache', tier: 'deep', domain: 'Foundations', usedIn: 4 }),
		row({ key: 'latch', term: 'Latch', tier: 'working', domain: 'Foundations', usedIn: 2 }),
		row({
			key: 'redis',
			term: 'Redis',
			tier: 'stub',
			domain: 'Systems',
			platform: 'Redis',
			usedIn: 1,
		}),
	];

	it('narrows by a facet and keeps the other facets counted', () => {
		const state = { ...emptyTermState(), domain: ['Foundations'] };
		expect(applyTermFilters(rows, state).map((r) => r.key)).toEqual(['cache', 'latch']);
		// The tier facet counts reflect the active domain facet.
		const tiers = termFacetValues(rows, state, 'tier');
		expect(tiers.find((t) => t.value === 'deep')?.count).toBe(1);
		expect(tiers.find((t) => t.value === 'stub')?.count).toBe(0);
	});

	it('combines facets with AND and values within a facet with OR', () => {
		const state = { ...emptyTermState(), domain: ['Foundations'], tier: ['deep', 'working'] };
		expect(applyTermFilters(rows, state).map((r) => r.key)).toEqual(['cache', 'latch']);
	});

	it('matches the search against the term and its definition', () => {
		const state = { ...emptyTermState(), q: 'redis' };
		expect(applyTermFilters(rows, state).map((r) => r.key)).toEqual(['redis']);
	});
});

describe('term metadata', () => {
	it('covers every glossary key, so no term is left unfiled', () => {
		const missing = Object.keys(GLOSSARY).filter((key) => !(key in TERM_METADATA));
		expect(missing, `glossary terms with no metadata:\n${missing.join('\n')}`).toEqual([]);
	});

	it('agrees with a term page front matter, which stays the source for a paged term', () => {
		const problems: string[] = [];
		for (const p of pages) {
			const key = keyForSlug(p.slug);
			if (!key) continue;
			const meta = TERM_METADATA[key];
			if (!meta) continue;
			if (p.meta.domain && p.meta.domain !== meta.domain) {
				problems.push(`${p.slug}: page domain "${p.meta.domain}" vs metadata "${meta.domain}"`);
			}
			if (p.meta.kind && p.meta.kind !== meta.kind) {
				problems.push(`${p.slug}: page kind "${p.meta.kind}" vs metadata "${meta.kind}"`);
			}
			if (p.meta.platform && p.meta.platform !== meta.technology) {
				problems.push(
					`${p.slug}: page platform "${p.meta.platform}" vs metadata "${meta.technology ?? ''}"`,
				);
			}
		}
		expect(problems, `metadata disagrees with a term page:\n${problems.join('\n')}`).toEqual([]);
	});
});
