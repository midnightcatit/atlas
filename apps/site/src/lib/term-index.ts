/**
 * The term index: the one place the glossary's derived facts are assembled. It
 * reads the glossary, the curriculum spine, every markdown file the site renders,
 * and any term pages under content/terms, and produces the rows the index filters
 * and the records the modal and the term pages render.
 *
 * This module imports the content glob, so it is heavy. The index page imports it
 * directly (it needs the whole list to prerender), and the inline popover loads it
 * on demand the first time a reader opens a term, so the rest of the site never
 * carries the content it does not use.
 */
import { allModules, designs, journeys, projects, tracks } from '@m2m/curriculum';
import { GLOSSARY } from './glossary';
import { TERM_METADATA } from './term-metadata';
import { keyForSlug } from './term-pages';
import { renderMarkdown } from './content';
import { parseFrontmatter } from './frontmatter';
import {
	countProseWords,
	deriveTier,
	displayTerm,
	isCrossRef,
	sectionKeyFor,
	splitTermBody,
	type TermPlace,
	type TermRow,
	type TermSectionKey,
} from './terms';

const rawFiles = import.meta.glob('../content/**/*.md', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

/** The relative path of a glob key, e.g. "design/url-shortener.md". */
function rel(path: string): string {
	const i = path.indexOf('/content/');
	return i >= 0 ? path.slice(i + '/content/'.length) : path.replace(/^.*\//, '');
}

const moduleById = new Map(allModules.map((m) => [m.id, m]));
const designBySlug = new Map(designs.map((d) => [d.slug, d]));
const journeyBySlug = new Map(journeys.map((j) => [j.slug, j]));
const projectBySlug = new Map(projects.map((p) => [p.slug, p]));

/** Resolve a content file to the place it is, for the used-in backlinks. */
function placeFor(relPath: string): TermPlace | null {
	if (relPath.startsWith('terms/')) return null;
	if (relPath.startsWith('design/')) {
		const slug = relPath.slice('design/'.length).replace(/\.md$/, '');
		const d = designBySlug.get(slug);
		return { kind: 'design', title: d?.title ?? displayTerm(slug), href: `/design/${slug}` };
	}
	if (relPath.startsWith('build/')) {
		const slug = relPath.slice('build/'.length).replace(/\.md$/, '');
		const p = projectBySlug.get(slug);
		return { kind: 'project', title: p?.title ?? displayTerm(slug), href: `/build/${slug}` };
	}
	if (relPath.startsWith('journeys/')) {
		const rest = relPath.slice('journeys/'.length).replace(/\.md$/, '');
		const [slug, concept] = rest.split('/');
		if (concept) {
			const j = journeyBySlug.get(slug!);
			return {
				kind: 'journey',
				title: `${j?.title ?? displayTerm(slug!)}: ${displayTerm(concept)}`,
				href: `/journeys/${slug}/${concept}`,
			};
		}
		const j = journeyBySlug.get(slug!);
		return { kind: 'journey', title: j?.title ?? displayTerm(slug!), href: `/journeys/${slug}` };
	}
	const id = relPath.replace(/\.md$/, '');
	const m = moduleById.get(id);
	if (!m) return null;
	return {
		kind: 'module',
		title: `${m.id} ${m.title.split(':')[0]}`,
		href: `/${m.track.slug}/${m.slug}`,
	};
}

const TERM_TOKEN = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

interface Usage {
	/** The distinct places that use a term, keyed by glossary key. */
	places: Map<string, TermPlace[]>;
	/** The track a term is used in most, for the domain facet. */
	domains: Map<string, string>;
}

function readUsage(): Usage {
	const places = new Map<string, Set<string>>();
	const placeList = new Map<string, TermPlace>();
	const trackHits = new Map<string, Map<string, number>>();

	for (const [path, text] of Object.entries(rawFiles)) {
		const relPath = rel(path);
		const place = placeFor(relPath);
		if (!place) continue;
		const track = moduleById.get(relPath.replace(/\.md$/, ''))?.track.title ?? null;
		for (const match of text.matchAll(TERM_TOKEN)) {
			const key = (match[1] ?? '').trim().toLowerCase();
			if (!(key in GLOSSARY)) continue;
			const set = places.get(key) ?? new Set<string>();
			if (!set.has(place.href)) {
				set.add(place.href);
				placeList.set(`${key}\u0000${place.href}`, place);
			}
			places.set(key, set);
			if (track) {
				const hits = trackHits.get(key) ?? new Map<string, number>();
				hits.set(track, (hits.get(track) ?? 0) + 1);
				trackHits.set(key, hits);
			}
		}
	}

	const result: Map<string, TermPlace[]> = new Map();
	for (const [key, set] of places) {
		const list = [...set].map((href) => placeList.get(`${key}\u0000${href}`)!).filter(Boolean);
		list.sort((a, b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title, 'en'));
		result.set(key, list);
	}

	const domains = new Map<string, string>();
	for (const [key, hits] of trackHits) {
		let best: string | null = null;
		let bestN = 0;
		for (const [track, n] of hits) {
			if (n > bestN) {
				best = track;
				bestN = n;
			}
		}
		if (best) domains.set(key, best);
	}

	return { places: result, domains };
}

/** A word-boundary pattern for a term, allowing a trailing plural and hyphen or
    space between its words, so a definition that says "flip-flops" finds the term
    keyed "flip-flop". */
function mentionPattern(key: string): RegExp {
	const esc = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[-\s]+/g, '[-\\s]+');
	return new RegExp(`\\b${esc}s?\\b`, 'i');
}

/** How many other definitions mention each term. */
function readInDegree(): Map<string, number> {
	const keys = Object.keys(GLOSSARY);
	const patterns = new Map(keys.map((k) => [k, mentionPattern(k)]));
	const out = new Map<string, number>();
	for (const key of keys) {
		const pattern = patterns.get(key)!;
		let n = 0;
		for (const other of keys) {
			if (other !== key && pattern.test(GLOSSARY[other]!)) n += 1;
		}
		out.set(key, n);
	}
	return out;
}

export interface TermPanel {
	id: string;
	title: string;
	html: string;
}

export interface TermRecord {
	/** The URL slug, the file's basename. */
	slug: string;
	/** The glossary key it resolves to. */
	key: string;
	tier: 'deep' | 'working';
	domain: string | null;
	kind: string | null;
	platform: string | null;
	related: string[];
	references: string[];
	lastReviewed: string | null;
	/** Every `## ` section, rendered, for the full page. */
	panels: TermPanel[];
	/** The named sections, rendered, for the modal. */
	sections: Partial<Record<TermSectionKey, string>>;
}

export interface TermIndex {
	rows: TermRow[];
	/** Records by glossary key, for terms that have a page. */
	records: Record<string, TermRecord>;
	/** The used-in backlinks by glossary key. */
	places: Map<string, TermPlace[]>;
	/** The distinct track-derived domains, in spine order. */
	domains: string[];
}

function slugify(text: string): string {
	const base = text
		.replace(/<[^>]+>/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60);
	return base || 'section';
}

function readRecords(): { records: Record<string, TermRecord>; slugByKey: Map<string, string> } {
	const records: Record<string, TermRecord> = {};
	const slugByKey = new Map<string, string>();
	for (const [path, raw] of Object.entries(rawFiles)) {
		const relPath = rel(path);
		if (!relPath.startsWith('terms/')) continue;
		const slug = relPath.slice('terms/'.length).replace(/\.md$/, '');
		const key = keyForSlug(slug);
		if (!key) continue;
		const { meta, body } = parseFrontmatter(raw);
		const panels: TermPanel[] = [];
		const seen = new Map<string, number>();
		for (const { title, md } of splitTermBody(body)) {
			if (!title && !md.trim()) continue;
			const rendered = renderMarkdown(md);
			let id = slugify(title);
			const n = seen.get(id) ?? 0;
			seen.set(id, n + 1);
			if (n > 0) id = `${id}-${n}`;
			panels.push({ id, title, html: rendered.html });
		}
		const sections: Partial<Record<TermSectionKey, string>> = {};
		for (const panel of panels) {
			const section = sectionKeyFor(panel.title);
			if (section && !(section in sections)) sections[section] = panel.html;
		}
		const tier = meta.tier === 'deep' ? 'deep' : 'working';
		records[key] = {
			slug,
			key,
			tier,
			domain: meta.domain ?? null,
			kind: meta.kind ?? null,
			platform: meta.platform ?? null,
			related: meta.related ?? [],
			references: meta.references ?? [],
			lastReviewed: meta.last_reviewed ?? null,
			panels,
			sections,
		};
		slugByKey.set(key, slug);
	}
	return { records, slugByKey };
}

let cached: TermIndex | null = null;

/** Build the whole term index once. */
export function termIndex(): TermIndex {
	if (cached) return cached;
	const usage = readUsage();
	const inDegree = readInDegree();
	const { records, slugByKey } = readRecords();

	const rows: TermRow[] = Object.entries(GLOSSARY).map(([key, definition]) => {
		const places = usage.places.get(key) ?? [];
		const degree = inDegree.get(key) ?? 0;
		const tier = deriveTier(places.length, degree, isCrossRef(definition));
		const record = records[key];
		const meta = TERM_METADATA[key];
		return {
			key,
			term: displayTerm(key),
			definition,
			tier,
			// A term page's front matter is the source for a paged term; the
			// hand-authored metadata fills the rest, and the track a term is used in
			// is the last fallback, so no term is left unfiled.
			domain: record?.domain ?? meta?.domain ?? usage.domains.get(key) ?? null,
			platform: record?.platform ?? meta?.technology ?? null,
			kind: record?.kind ?? meta?.kind ?? null,
			usedIn: places.length,
			inDegree: degree,
			hasPage: !!record,
			slug: slugByKey.get(key) ?? null,
		};
	});
	rows.sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }));

	const domains = tracks.map((t) => t.title);
	cached = { rows, records, places: usage.places, domains };
	return cached;
}

/** The used-in backlinks for a term, from the same pass. */
export function usedInFor(key: string): TermPlace[] {
	return termIndex().places.get(key) ?? [];
}

/** The word count of each named section of a term body, for the guard. */
export function sectionWordCounts(body: string): { title: string; words: number }[] {
	return splitTermBody(body).map(({ title, md }) => ({ title, words: countProseWords(md) }));
}
