import { designs, findDesign } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';
import { loadDesign, loadDesignPanels } from '$lib/design';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => designs.map((d) => ({ slug: d.slug }));

export const load: PageLoad = async ({ params }) => {
	const design = findDesign(params.slug);
	if (!design) error(404, 'No such design');

	// The backlink layer, derived from the catalogue rather than stored twice. A
	// component or pattern page lists every design that names it: a design names a
	// component it hand-waves in `components`, and a pattern it leans on in
	// `patterns`. The parents are the narrower set that hand-wave this component,
	// which is what a breadcrumb back to the design you drilled from shows.
	const usedBy = designs.filter(
		(d) =>
			d.slug !== design.slug &&
			(d.components.includes(design.slug) || d.patterns.includes(design.slug)),
	);
	const parents = designs.filter(
		(d) => d.slug !== design.slug && d.components.includes(design.slug),
	);

	// The design's own body is loaded on its own, from the lazy per-design glob,
	// so this page never carries every design.
	const doc = await loadDesign(design.slug);
	return {
		design,
		meta: doc?.meta ?? null,
		segments: doc?.segments ?? [],
		headings: doc?.headings ?? [],
		panels: (await loadDesignPanels(design.slug)) ?? [],
		hurry: doc?.hurry ?? null,
		beginner: doc?.beginner ?? null,
		usedBy,
		parents,
	};
};
