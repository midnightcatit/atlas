/**
 * The browse workspace state: the five facets, the search, the selected item,
 * and the mode, plus the trimmed row the list renders. All of it is one URL,
 * so the shapes here are the shape of that query string.
 */

/** The five facets. Within a facet, values combine with OR; across, with AND. */
export const FACETS = ['kind', 'domain', 'difficulty', 'uses', 'patterns'] as const;
export type FacetKey = (typeof FACETS)[number];

/** The three modes over one catalogue. */
export type Mode = 'catalogue' | 'detail' | 'graph';

/** The learning-order presets. Each writes to the difficulty facet. */
export type Preset = 'start' | 'working' | 'deep';

/** One list row: only the fields the catalogue needs, so the payload stays small. */
export interface DesignRow {
	slug: string;
	title: string;
	kind: string;
	domain: string;
	difficulty: string;
	lede: string;
	components: string[];
	patterns: string[];
}

export interface BrowseState {
	kind: string[];
	domain: string[];
	difficulty: string[];
	uses: string[];
	patterns: string[];
	q: string;
	item: string | null;
	mode: Mode;
}

export function emptyState(): BrowseState {
	return {
		kind: [],
		domain: [],
		difficulty: [],
		uses: [],
		patterns: [],
		q: '',
		item: null,
		mode: 'catalogue',
	};
}
