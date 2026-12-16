import { describe, expect, it } from 'vitest';
import {
	activePreset,
	applyFilters,
	buildQuery,
	facetValues,
	parseState,
	sortRows,
} from './filter';
import { emptyState, type BrowseState, type DesignRow } from './types';

function row(over: Partial<DesignRow> & { slug: string }): DesignRow {
	return {
		title: over.slug,
		kind: 'product',
		domain: 'Infrastructure and platform',
		difficulty: 'mid',
		lede: '',
		components: [],
		patterns: [],
		...over,
	};
}

const rows: DesignRow[] = [
	row({
		slug: 'rate-limiter',
		kind: 'product',
		difficulty: 'entry',
		components: ['redis'],
		patterns: ['throttling'],
		lede: 'a limiter',
	}),
	row({
		slug: 'news-feed',
		kind: 'product',
		difficulty: 'mid',
		components: ['redis', 'kafka'],
		patterns: ['fan-out'],
	}),
	row({ slug: 'redis', kind: 'component', difficulty: 'mid', patterns: ['caching'] }),
	row({
		slug: 'replication',
		kind: 'pattern',
		difficulty: 'senior',
		patterns: ['replication', 'fan-out'],
	}),
];

function state(over: Partial<BrowseState>): BrowseState {
	return { ...emptyState(), ...over };
}

describe('applyFilters', () => {
	it('returns every row when nothing is selected', () => {
		expect(applyFilters(rows, emptyState())).toHaveLength(4);
	});

	it('combines values within a facet with OR and facets with AND', () => {
		const s = state({ kind: ['component', 'pattern'], difficulty: ['mid'] });
		const got = applyFilters(rows, s).map((r) => r.slug);
		expect(got).toEqual(['redis']);
	});

	it('matches the search across title, lede and components', () => {
		expect(applyFilters(rows, state({ q: 'limiter' })).map((r) => r.slug)).toEqual([
			'rate-limiter',
		]);
		expect(applyFilters(rows, state({ q: 'kafka' })).map((r) => r.slug)).toEqual(['news-feed']);
	});

	it('filters by the patterns a design applies', () => {
		expect(applyFilters(rows, state({ patterns: ['fan-out'] })).map((r) => r.slug)).toEqual([
			'news-feed',
			'replication',
		]);
	});
});

describe('facetValues', () => {
	it('counts a value against the other facets, not its own', () => {
		const s = state({ kind: ['product'] });
		const uses = facetValues(rows, s, 'uses');
		const redis = uses.find((v) => v.value === 'redis');
		expect(redis?.count).toBe(2);
		const kind = facetValues(rows, s, 'kind');
		expect(kind.find((v) => v.value === 'product')?.count).toBe(2);
		// Within the kind facet values are OR, so checking component alongside
		// product would yield the two products and the one component.
		expect(kind.find((v) => v.value === 'component')?.count).toBe(3);
	});

	it('narrows counts with the search, so no nonzero count yields zero', () => {
		const s = state({ q: 'limiter' });
		const kind = facetValues(rows, s, 'kind');
		expect(kind.find((v) => v.value === 'product')?.count).toBe(1);
		expect(kind.find((v) => v.value === 'component')?.count).toBe(0);
	});

	it('sorts the uses facet by count then name', () => {
		const uses = facetValues(rows, emptyState(), 'uses').map((v) => v.value);
		expect(uses).toEqual(['redis', 'kafka']);
	});

	it('counts the patterns facet against the other facets, not its own', () => {
		const s = state({ kind: ['product'] });
		const patterns = facetValues(rows, s, 'patterns');
		expect(patterns.find((v) => v.value === 'fan-out')?.count).toBe(1);
		expect(patterns.find((v) => v.value === 'throttling')?.count).toBe(1);
		expect(patterns.find((v) => v.value === 'caching')?.count).toBe(0);
	});

	it('sorts the patterns facet by count then name', () => {
		const patterns = facetValues(rows, emptyState(), 'patterns').map((v) => v.value);
		expect(patterns).toEqual(['fan-out', 'caching', 'replication', 'throttling']);
	});
});

describe('activePreset and sortRows', () => {
	it('recognises the three presets', () => {
		expect(activePreset(state({ difficulty: ['entry'] }))).toBe('start');
		expect(activePreset(state({ difficulty: ['mid', 'entry'] }))).toBe('working');
		expect(activePreset(state({ difficulty: ['senior', 'mid'] }))).toBe('deep');
		expect(activePreset(state({ difficulty: ['entry', 'senior'] }))).toBeNull();
	});

	it('sorts entry to senior under a preset and keeps published order otherwise', () => {
		const s = state({ difficulty: ['entry'] });
		expect(sortRows(rows, s).map((r) => r.slug)).toEqual([
			'rate-limiter',
			'news-feed',
			'redis',
			'replication',
		]);
		expect(sortRows(rows, emptyState()).map((r) => r.slug)).toEqual([
			'rate-limiter',
			'news-feed',
			'redis',
			'replication',
		]);
	});
});

describe('parseState and buildQuery', () => {
	it('round-trips a full state', () => {
		const s = state({
			kind: ['component', 'pattern'],
			domain: ['Storage and files'],
			difficulty: ['senior'],
			uses: ['redis'],
			patterns: ['fan-out'],
			q: 'cache',
			item: 'redis',
			mode: 'detail',
		});
		const back = parseState(new URLSearchParams(buildQuery(s)));
		expect(back).toEqual(s);
	});

	it('accepts repeated params and comma lists alike', () => {
		const s = parseState(new URLSearchParams('kind=component&kind=pattern&uses=redis,kafka'));
		expect(s.kind).toEqual(['component', 'pattern']);
		expect(s.uses).toEqual(['redis', 'kafka']);
	});

	it('reads the patterns param the same way as uses', () => {
		expect(parseState(new URLSearchParams('patterns=fan-out,caching')).patterns).toEqual([
			'fan-out',
			'caching',
		]);
		expect(buildQuery(state({ patterns: ['fan-out'] }))).toBe('patterns=fan-out');
	});

	it('infers detail when an item is present and mode is absent', () => {
		expect(parseState(new URLSearchParams('item=redis')).mode).toBe('detail');
		expect(parseState(new URLSearchParams('')).mode).toBe('catalogue');
	});

	it('drops detail when there is no item to show', () => {
		expect(parseState(new URLSearchParams('mode=detail')).mode).toBe('catalogue');
	});

	it('leaves the default state out of the query', () => {
		expect(buildQuery(emptyState())).toBe('');
	});
});
