import { error } from '@sveltejs/kit';
import { termIndex } from '$lib/term-index';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

/**
 * One prerendered page per term that has one. The list is empty while no term
 * pages are authored, so the route builds cleanly with an empty content/terms.
 */
export const entries: EntryGenerator = () =>
	termIndex()
		.rows.filter((r) => r.hasPage && r.slug)
		.map((r) => ({ slug: r.slug! }));

export const load: PageLoad = ({ params }) => {
	const index = termIndex();
	const row = index.rows.find((r) => r.slug === params.slug);
	const record = row ? (index.records[row.key] ?? null) : null;
	if (!row || !record) error(404, 'No such term');

	const related = (record.related ?? [])
		.map((key) => index.rows.find((r) => r.key === key.trim().toLowerCase()))
		.filter((r): r is NonNullable<typeof r> => Boolean(r));

	return {
		row,
		record,
		related,
		places: index.places.get(row.key) ?? [],
	};
};
