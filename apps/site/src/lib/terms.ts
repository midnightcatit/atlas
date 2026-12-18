/**
 * The glossary's derived layer: what the index shows about a term beyond its
 * one-line definition, and the pure logic behind the filters and the tier rule.
 *
 * Nothing here reads files or imports the curriculum, so it is cheap to test.
 * The assembly (which content uses which term, which terms have pages) lives in
 * `term-index.ts`, which feeds this module the numbers.
 */

export type Tier = 'deep' | 'working' | 'stub';

export const TIER_VALUES: Tier[] = ['deep', 'working', 'stub'];

/** The reader-facing name of a tier. A quiet chip, never a headline. */
export const TIER_LABELS: Record<Tier, string> = {
	deep: 'Foundational',
	working: 'Working',
	stub: 'Stub',
};

export const KIND_VALUES = [
	'concept',
	'mechanism',
	'structure',
	'protocol',
	'role',
	'metric',
	'pattern',
	'service',
] as const;
export type Kind = (typeof KIND_VALUES)[number];

export function displayTerm(key: string): string {
	const spaced = key.replace(/-/g, ' ');
	return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** The letter a term files under, matching the index anchors. */
export function letterOf(term: string): string {
	return term.charAt(0).toLowerCase();
}

/** Where a term is used: a module, a journey, a design, or a build project. */
export interface TermPlace {
	kind: 'module' | 'journey' | 'design' | 'project';
	title: string;
	href: string;
}

/** One row of the index: the term plus everything derived about it. */
export interface TermRow {
	key: string;
	term: string;
	definition: string;
	tier: Tier;
	/** The track whose content leans on the term most, or null when no track does. */
	domain: string | null;
	/** The technology or platform named by the term's page, when it has one. */
	platform: string | null;
	/** The kind named by the term's page, when it has one. */
	kind: string | null;
	/** How many distinct places use the term. */
	usedIn: number;
	/** How many other term definitions mention it. */
	inDegree: number;
	/** Whether a content/terms page exists for it. */
	hasPage: boolean;
	/** The page's URL slug, when it has one. */
	slug: string | null;
}

export function termHref(row: Pick<TermRow, 'slug' | 'term'>): string {
	return row.slug ? `/glossary/${row.slug}` : `/glossary#${letterOf(row.term)}`;
}

/**
 * The tier rule, stated once so the index, the guards, and the docs agree. A
 * term's tier follows how many places use it and how many other definitions lean
 * on it, both counted in `term-index.ts`:
 *
 * - a pure cross-reference ("See X") is always a stub;
 * - foundational (deep) when it is used in two or more places and three or more
 *   definitions lean on it, or when five or more definitions lean on it;
 * - working when two or more places use it, or two or more definitions lean on it;
 * - otherwise a stub.
 */
export function deriveTier(usedIn: number, inDegree: number, crossRef: boolean): Tier {
	if (crossRef) return 'stub';
	if ((usedIn >= 2 && inDegree >= 3) || inDegree >= 5) return 'deep';
	if (usedIn >= 2 || inDegree >= 2) return 'working';
	return 'stub';
}

/** A "See X" entry, which is a pointer rather than a definition. */
export function isCrossRef(definition: string): boolean {
	return /^\s*see\s/i.test(definition);
}

// --- filters: within a facet OR, across facets AND, counts reflect the rest ---

export const TERM_FACETS = ['tier', 'domain', 'platform', 'kind'] as const;
export type TermFacet = (typeof TERM_FACETS)[number];

export interface TermState {
	tier: string[];
	domain: string[];
	platform: string[];
	kind: string[];
	q: string;
}

export function emptyTermState(): TermState {
	return { tier: [], domain: [], platform: [], kind: [], q: '' };
}

function termHaystack(row: TermRow): string {
	return [row.term, row.definition, row.domain ?? '', row.kind ?? '', row.platform ?? '']
		.join(' ')
		.toLowerCase();
}

export function matchesTermSearch(row: TermRow, q: string): boolean {
	const needle = q.trim().toLowerCase();
	return needle.length === 0 || termHaystack(row).includes(needle);
}

function termHasValue(row: TermRow, facet: TermFacet, value: string): boolean {
	switch (facet) {
		case 'tier':
			return row.tier === value;
		case 'domain':
			return row.domain === value;
		case 'platform':
			return row.platform === value;
		case 'kind':
			return row.kind === value;
	}
}

function matchesTermFacets(row: TermRow, state: TermState, exclude?: TermFacet): boolean {
	for (const facet of TERM_FACETS) {
		if (facet === exclude) continue;
		const selected = state[facet];
		if (selected.length === 0) continue;
		if (!selected.some((v) => termHasValue(row, facet, v))) return false;
	}
	return true;
}

export function applyTermFilters(rows: TermRow[], state: TermState): TermRow[] {
	return rows.filter((row) => matchesTermSearch(row, state.q) && matchesTermFacets(row, state));
}

/** The values of a facet that actually appear, in a stable order. */
function candidateTermValues(rows: TermRow[], facet: TermFacet): string[] {
	if (facet === 'tier') return TIER_VALUES.filter((t) => rows.some((r) => r.tier === t));
	const seen = new Set<string>();
	for (const row of rows) {
		const value = row[facet];
		if (value) seen.add(value);
	}
	return [...seen].sort((a, b) => a.localeCompare(b, 'en'));
}

export interface TermFacetValue {
	value: string;
	count: number;
}

/**
 * Every value of a facet with the count checking it would yield, given the search
 * and the other active facets. A value's own facet does not narrow it, because
 * within a facet values combine with OR.
 */
export function termFacetValues(
	rows: TermRow[],
	state: TermState,
	facet: TermFacet,
): TermFacetValue[] {
	const base = rows.filter(
		(row) => matchesTermSearch(row, state.q) && matchesTermFacets(row, state, facet),
	);
	const selected = state[facet];
	return candidateTermValues(rows, facet).map((value) => {
		const effective = selected.includes(value) ? selected : [...selected, value];
		const count = base.filter((row) => effective.some((v) => termHasValue(row, facet, v))).length;
		return { value, count };
	});
}

/** How many values are checked across the facets and how many words are typed. */
export function termActiveCount(state: TermState): number {
	let n = TERM_FACETS.reduce((sum, facet) => sum + state[facet].length, 0);
	if (state.q.trim()) n += 1;
	return n;
}

// --- term page sections ---

export type TermSectionKey = 'plain' | 'precise' | 'example' | 'where' | 'wrong' | 'firstPrinciple';

/** The canonical heading of each section, in the order a page reads. */
export const TERM_SECTIONS: { key: TermSectionKey; title: string }[] = [
	{ key: 'plain', title: 'In plain terms' },
	{ key: 'precise', title: 'The idea, more precisely' },
	{ key: 'example', title: 'A concrete example' },
	{ key: 'where', title: 'Where you meet it' },
	{ key: 'wrong', title: 'What people get wrong' },
	{ key: 'firstPrinciple', title: 'The first principle' },
];

/** Which sections a page of each tier must carry, by the research decision. */
export const TIER_SECTIONS: Record<'deep' | 'working', TermSectionKey[]> = {
	deep: ['plain', 'precise', 'example', 'where', 'wrong', 'firstPrinciple'],
	working: ['plain', 'example', 'where'],
};

/** Map a `## ` heading to the section it names, or null for an extra section. */
export function sectionKeyFor(title: string): TermSectionKey | null {
	const t = title.trim().toLowerCase();
	if (/plain terms|in plain/.test(t)) return 'plain';
	if (/more precisely|the idea/.test(t)) return 'precise';
	if (/concrete example|^example\b/.test(t)) return 'example';
	if (/where you meet/.test(t)) return 'where';
	if (/get wrong|common (mistake|confusion|misuse)/.test(t)) return 'wrong';
	if (/first principle|problem it (addresses|solves)/.test(t)) return 'firstPrinciple';
	return null;
}

/**
 * Split a term body into its `## ` sections by heading, the same way the design
 * renderer splits a spine. A `## ` line inside a fenced code block is not a
 * boundary. The intro before the first heading is dropped; a term page's prose
 * lives under headings.
 */
export function splitTermBody(body: string): { title: string; md: string }[] {
	const out: { title: string; md: string }[] = [];
	let title = '';
	let buf: string[] = [];
	let fenced = false;
	const flush = () => {
		if (title || buf.join('').trim()) out.push({ title, md: buf.join('\n').trim() });
		buf = [];
	};
	for (const line of body.split('\n')) {
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
		const h = fenced ? null : /^##\s+(.+?)\s*$/.exec(line);
		if (h) {
			flush();
			title = h[1]!.trim();
		} else {
			buf.push(line);
		}
	}
	flush();
	return out;
}

/** The raw markdown of each named section, by key, from a term body. */
export function termSections(body: string): Partial<Record<TermSectionKey, string>> {
	const sections: Partial<Record<TermSectionKey, string>> = {};
	for (const { title, md } of splitTermBody(body)) {
		const key = sectionKeyFor(title);
		if (key && !(key in sections)) sections[key] = md;
	}
	return sections;
}

/**
 * Count the prose words in a panel the way the site's digestibility gate does:
 * code, directives, figure markers, and inline-term markup do not count.
 */
export function countProseWords(text: string): number {
	const stripped = text
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/`[^`]*`/g, ' ')
		.replace(/^\s*:::[^\n]*$/gm, ' ')
		.replace(/<!--figure:[a-z0-9-]+-->/g, ' ')
		.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, key, label) => (label ?? key).trim());
	return stripped.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** The panel word budget the research decision sets for a term page. */
export const PANEL_WORD_BUDGET = 120;

/**
 * The terms the research decision names as the foundational first batch, the ones
 * the first modules lean on. Once any term page exists, the tier floor guard
 * requires a page for each of these. Kept here so the guard and the docs share one
 * list rather than two that can drift.
 */
export const FUNDAMENTAL_TERMS = [
	'clock',
	'latch',
	'flip-flop',
	'register',
	'metastability',
	'synchronizer',
	'setup time',
	'hold time',
	'propagation delay',
	'slack',
	'critical path',
	'finite state machine',
	'mux',
	'hazard',
	'latency',
	'throughput',
	'jitter',
	'pipeline',
	'cache',
	'cache line',
	'false sharing',
	'page',
	'tlb',
	'syscall',
	'context switch',
	'atomic',
	'lock-free',
] as const;
