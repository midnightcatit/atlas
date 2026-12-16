import { designs, findDesign } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadDesign, loadDesignPanels } from '$lib/content';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => designs.map((d) => ({ slug: d.slug }));

export const load: PageLoad = ({ params }) => {
	const design = findDesign(params.slug);
	if (!design) error(404, 'No such design');

	const doc = loadDesign(design.slug);
	return {
		design,
		meta: doc?.meta ?? null,
		segments: doc?.segments ?? [],
		headings: doc?.headings ?? [],
		panels: loadDesignPanels(design.slug) ?? [],
	};
};
