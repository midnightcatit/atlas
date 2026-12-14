import { error } from '@sveltejs/kit';
import { tracks } from '@m2m/curriculum';
import { findView } from '$lib/map/views';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () =>
	['course', ...tracks.map((t) => `track-${t.slug}`)].map((id) => ({ id }));

export const load: PageLoad = ({ params }) => {
	const view = findView(params.id);
	if (!view) error(404, 'No such map');
	return { view };
};
