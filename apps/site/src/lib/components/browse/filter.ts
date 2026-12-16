/**
 * The browse workspace logic, kept pure and free of I/O so it is cheap to test:
 * one filter pass over the rows for the list, and the same pass for the facet
 * counts so a value's count always says what checking it would yield.
 */
import { FACETS, type BrowseState, type DesignRow, type FacetKey, type Mode } from './types';

export const KIND_VALUES = ['product', 'component', 'pattern'] as const;
export const DIFFICULTY_VALUES = ['entry', 'mid', 'senior'] as const;
const MODES: Mode[] = ['catalogue', 'detail', 'graph'];

/** The haystack a search term is matched against, lowercased. */
function haystack(row: DesignRow): string {
	return [row.title, row.lede, row.slug, row.domain, row.kind, ...row.components, ...row.patterns]
		.join(' ')
		.toLowerCase();
}

export function matchesSearch(row: DesignRow, q: string): boolean {
	const needle = q.trim().toLowerCase();
	return needle.length === 0 || haystack(row).includes(needle);
}

/** Whether a row carries one value of a facet. */
function hasValue(row: DesignRow, facet: FacetKey, value: string): boolean {
	switch (facet) {
		case 'kind':
			return row.kind === value;
		case 'domain':
			return row.domain === value;
		case 'difficulty':
			return row.difficulty === value;
		case 'uses':
			return row.components.includes(value);
		case 'patterns':
			return row.patterns.includes(value);
	}
}

/**
 * Whether a row passes every facet except `exclude`. An empty selection passes.
 * This is the AND across facets; the OR within a facet lives here too.
 */
function matchesFacets(row: DesignRow, state: BrowseState, exclude?: FacetKey): boolean {
	for (const facet of FACETS) {
		if (facet === exclude) continue;
		const selected = state[facet];
		if (selected.length === 0) continue;
		if (!selected.some((v) => hasValue(row, facet, v))) return false;
	}
	return true;
}

/** The rows the list shows: search and every facet, in the order given. */
export function applyFilters(rows: DesignRow[], state: BrowseState): DesignRow[] {
	return rows.filter((row) => matchesSearch(row, state.q) && matchesFacets(row, state));
}

/** The candidate values of a facet, before counts. */
function candidateValues(rows: DesignRow[], facet: FacetKey): string[] {
	if (facet === 'kind') return [...KIND_VALUES];
	if (facet === 'difficulty') return [...DIFFICULTY_VALUES];
	const seen = new Set<string>();
	for (const row of rows) {
		if (facet === 'domain') seen.add(row.domain);
		else if (facet === 'patterns') for (const p of row.patterns) seen.add(p);
		else for (const c of row.components) seen.add(c);
	}
	return [...seen].sort((a, b) => a.localeCompare(b, 'en'));
}

export interface FacetValue {
	value: string;
	count: number;
}

/**
 * Every value of a facet with the count checking it would yield, given the
 * search and the other active facets. A value's own facet does not narrow it,
 * because within a facet values combine with OR.
 */
export function facetValues(rows: DesignRow[], state: BrowseState, facet: FacetKey): FacetValue[] {
	const base = rows.filter(
		(row) => matchesSearch(row, state.q) && matchesFacets(row, state, facet),
	);
	const selected = state[facet];
	const values = candidateValues(rows, facet).map((value) => {
		const effective = selected.includes(value) ? selected : [...selected, value];
		const count = base.filter((row) => effective.some((v) => hasValue(row, facet, v))).length;
		return { value, count };
	});
	if (facet === 'uses' || facet === 'patterns') {
		// Long facet lists sort by count, then name, so the heavy values lead.
		values.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'en'));
	}
	return values;
}

const DIFFICULTY_RANK: Record<string, number> = { entry: 0, mid: 1, senior: 2 };

/** The learning-order preset a difficulty selection matches, or null. */
export function activePreset(state: BrowseState): 'start' | 'working' | 'deep' | null {
	const set = [...state.difficulty].sort().join(',');
	if (set === 'entry') return 'start';
	if (set === 'entry,mid') return 'working';
	if (set === 'mid,senior') return 'deep';
	return null;
}

/**
 * The list order. The published order is the default; a learning-order preset
 * re-sorts by difficulty, entry to senior, and keeps the published order within
 * a difficulty because the sort is stable.
 */
export function sortRows(rows: DesignRow[], state: BrowseState): DesignRow[] {
	if (!activePreset(state)) return rows;
	return [...rows].sort(
		(a, b) => (DIFFICULTY_RANK[a.difficulty] ?? 9) - (DIFFICULTY_RANK[b.difficulty] ?? 9),
	);
}

/** Split a facet param that may be repeated and comma-separated. */
function readList(params: URLSearchParams, key: FacetKey): string[] {
	const parts = params.getAll(key).flatMap((raw) => raw.split(','));
	const out: string[] = [];
	for (const part of parts) {
		const value = part.trim();
		if (value && !out.includes(value)) out.push(value);
	}
	return out;
}

export function parseState(params: URLSearchParams): BrowseState {
	const item = params.get('item')?.trim() || null;
	const rawMode = params.get('mode');
	let mode: Mode = MODES.includes(rawMode as Mode)
		? (rawMode as Mode)
		: item
			? 'detail'
			: 'catalogue';
	if (mode === 'detail' && !item) mode = 'catalogue';
	return {
		kind: readList(params, 'kind'),
		domain: readList(params, 'domain'),
		difficulty: readList(params, 'difficulty'),
		uses: readList(params, 'uses'),
		patterns: readList(params, 'patterns'),
		q: params.get('q') ?? '',
		item,
		mode,
	};
}

/** The query string for a state, with the defaults left out. */
export function buildQuery(state: BrowseState): string {
	const params = new URLSearchParams();
	for (const facet of FACETS) {
		if (state[facet].length) params.set(facet, state[facet].join(','));
	}
	if (state.q) params.set('q', state.q);
	if (state.item) params.set('item', state.item);
	if (state.mode !== 'catalogue') params.set('mode', state.mode);
	return params.toString();
}

/** How many values are checked across the facets and how many terms are typed. */
export function activeFilterCount(state: BrowseState): number {
	let n = FACETS.reduce((sum, facet) => sum + state[facet].length, 0);
	if (state.q.trim()) n += 1;
	return n;
}
