/**
 * The client face of the search: it reads the build-time index and turns a query
 * into ranked hits with a title, a kind, and a link. The index holds only keys
 * and terms; the title and the URL for each key come from the curriculum, the
 * same data the nav and the atlas already read, so a hit never drifts from the
 * page it points at.
 */
import { findDesign, findModule, journeys, moduleHref, projects } from '@m2m/curriculum';
import index from 'virtual:m2m/search-index';
import { parseKey, searchDocs, type SearchIndex } from './search-core';

const INDEX = index as SearchIndex;

/** One search result, ready to render. */
export interface SiteHit {
	/** The page to open, with the section anchor when a heading matched. */
	href: string;
	title: string;
	kind: 'Module' | 'Design' | 'Journey' | 'Project';
	/** A module's id for a small chip, or an empty string for the other kinds. */
	id: string;
	/** The matched section headings, for the snippet under the title. */
	matches: string[];
	score: number;
}

/** Resolve a document key to its title, link, and kind, or null when it names nothing. */
function resolveDoc(key: string): Omit<SiteHit, 'matches' | 'score'> | null {
	const parsed = parseKey(key);
	if (!parsed) return null;
	switch (parsed.kind) {
		case 'module': {
			const m = findModule(parsed.id);
			return m ? { href: moduleHref(m), title: m.title, kind: 'Module', id: m.id } : null;
		}
		case 'design': {
			const d = findDesign(parsed.id);
			return d ? { href: `/design/${d.slug}`, title: d.title, kind: 'Design', id: '' } : null;
		}
		case 'journey': {
			const j = journeys.find((x) => x.slug === parsed.id);
			return j ? { href: `/journeys/${j.slug}`, title: j.title, kind: 'Journey', id: '' } : null;
		}
		case 'concept': {
			const j = journeys.find((x) => x.slug === parsed.journey);
			const c = j?.concepts.find((x) => x.slug === parsed.id);
			return j && c
				? { href: `/journeys/${j.slug}/${c.slug}`, title: c.title, kind: 'Journey', id: '' }
				: null;
		}
		case 'project': {
			const p = projects.find((x) => x.slug === parsed.id);
			return p ? { href: `/build/${p.slug}`, title: p.title, kind: 'Project', id: '' } : null;
		}
	}
	return null;
}

/** Search the deep-dive prose. An empty or unmatched query returns no hits. */
export function searchSite(query: string): SiteHit[] {
	const hits: SiteHit[] = [];
	for (const hit of searchDocs(INDEX, query)) {
		const doc = INDEX.docs[hit.doc];
		if (!doc) continue;
		const meta = resolveDoc(doc.key);
		if (!meta) continue;
		const matches = hit.headings
			.slice(0, 2)
			.map((i) => doc.headings[i]?.text ?? '')
			.filter(Boolean);
		const anchor = hit.headings[0] != null ? doc.headings[hit.headings[0]]?.id : undefined;
		hits.push({
			...meta,
			href: anchor ? `${meta.href}#${anchor}` : meta.href,
			matches,
			score: hit.score,
		});
	}
	return hits;
}
