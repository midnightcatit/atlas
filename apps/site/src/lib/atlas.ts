import {
	designs,
	findDesign,
	findModule,
	journeys,
	projects,
	tracks,
	type DesignKind,
	type PlacedModule,
} from '@m2m/curriculum';
import { GLOSSARY } from './glossary';
import { TERM_PAGE_SLUGS } from './term-pages';
import { CLOUD_EQUIVALENTS, equivalentSearchTerms, equivalentSummary } from './cloud-equivalents';
import { mayViewPath, type Viewer } from './gated';

/** The viewer used when none is given: no session, so every private page hides. */
const NO_VIEWER: Viewer = { allowed: false, admin: false };

export interface AtlasEntry {
	title: string;
	text: string;
	href: string;
	/** Extra words the row does not show but the filter still matches, so a term
	    the deep dive discusses can find its module. */
	search?: string;
	/** A compact data line shown under the row, e.g. the cloud equivalents. */
	extra?: string;
}

export interface AtlasGroup {
	id: string;
	title: string;
	entries: AtlasEntry[];
}

/** The same display rule the glossary index uses, so anchors line up. */
function displayTerm(key: string): string {
	const spaced = key.replace(/-/g, ' ');
	return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * The three kinds of design, in the order they read: products, then components,
 * then patterns. Each becomes its own atlas section.
 */
const DESIGN_KINDS: { kind: DesignKind; title: string }[] = [
	{ kind: 'product', title: 'Product designs' },
	{ kind: 'component', title: 'Component designs' },
	{ kind: 'pattern', title: 'Design patterns' },
];

/**
 * The words the atlas filter matches for a design beyond its own title and lede:
 * its domain and difficulty, and the names of the components and patterns it
 * uses. Resolving a slug to its title is what lets "redis" or "consensus" find
 * every design that builds on that component or pattern, not just its own page.
 */
function designSearchText(d: (typeof designs)[number]): string {
	const names = [...d.components, ...d.patterns].map((slug) => findDesign(slug)?.title ?? slug);
	return [d.domain, d.difficulty, ...names].join(' ');
}

/**
 * Every named thing on the site, one line each, grouped the way the site is
 * organized: the spine track by track, then the glossary, the journeys, the
 * designs by kind, and the projects. The private modules are left out unless the
 * reader's session is allowed, so they never enter the rows or the search index
 * behind them.
 */
export function atlasGroups(viewer: Viewer = NO_VIEWER): AtlasGroup[] {
	const groups: AtlasGroup[] = [];

	for (const track of tracks) {
		const entries = track.modules
			.filter((m) => mayViewPath(`/${track.slug}/${m.slug}`, viewer))
			.map((m) => {
				// Cloud modules carry a provider equivalents table, shown as a data
				// line and matched in full by the atlas filter.
				const rows = track.slug === 'cloud' ? CLOUD_EQUIVALENTS[m.id] : undefined;
				// A module's prerequisites, named and matched only for the pages the
				// reader may open, so a gated floor never leaks into an atlas row.
				const prereqs = (m.requires ?? [])
					.map((id) => findModule(id))
					.filter(
						(p): p is PlacedModule =>
							p != null && mayViewPath(`/${p.track.slug}/${p.slug}`, viewer),
					);
				const search = [
					m.quantLens,
					rows ? equivalentSearchTerms(rows) : '',
					prereqs.map((p) => p.title).join(' '),
				]
					.filter(Boolean)
					.join(' ');
				const extra = [
					rows ? equivalentSummary(rows) : '',
					prereqs.length
						? `Read first: ${prereqs.map((p) => `${p.id} ${p.title.split(':')[0]}`).join(', ')}`
						: '',
				]
					.filter(Boolean)
					.join(' · ');
				return {
					title: `${m.id} ${m.title.split(':')[0]}`,
					text: m.summary,
					href: `/${track.slug}/${m.slug}`,
					search,
					...(extra ? { extra } : {}),
				};
			});
		// A track with no entry the reader may open drops whole, so its title never
		// names it: the whole runtime track is admin only, so it leaves no heading
		// behind for a reader who is not an admin.
		if (entries.length === 0) continue;
		groups.push({ id: `track-${track.slug}`, title: `Track ${track.index} · ${track.title}`, entries });
	}

	groups.push({
		id: 'glossary',
		title: 'Glossary',
		entries: Object.entries(GLOSSARY)
			.map(([key, definition]) => {
				const term = displayTerm(key);
				// A term with a page of its own goes to that page; otherwise the row
				// lands on the term's letter in the index.
				const slug = TERM_PAGE_SLUGS.get(key);
				return {
					title: term,
					text: definition,
					href: slug ? `/glossary/${slug}` : `/glossary#${term.charAt(0).toLowerCase()}`,
				};
			})
			.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' })),
	});

	groups.push({
		id: 'journeys',
		title: 'Journeys',
		entries: journeys.map((j) => ({ title: j.title, text: j.app, href: `/journeys/${j.slug}` })),
	});

	for (const { kind, title } of DESIGN_KINDS) {
		const list = designs.filter((d) => d.kind === kind);
		if (!list.length) continue;
		groups.push({
			id: `designs-${kind}`,
			title,
			entries: list.map((d) => ({
				title: d.title,
				text: d.lede,
				href: `/design/${d.slug}`,
				search: designSearchText(d),
				// The mono data line: where the design sits and how hard it is.
				extra: `${d.domain} · ${d.difficulty}`,
			})),
		});
	}

	groups.push({
		id: 'projects',
		title: 'Build it',
		entries: projects.map((p) => ({ title: p.title, text: p.lede, href: `/build/${p.slug}` })),
	});

	return groups;
}

export function countEntries(groups: AtlasGroup[]): number {
	return groups.reduce((n, g) => n + g.entries.length, 0);
}
