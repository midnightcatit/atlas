import { designs } from '@m2m/curriculum';
import type { PageLoad } from './$types';

/**
 * The list fields for every design, shipped in the page payload so the catalogue
 * renders in the prerendered HTML and filters on the client. The full spine stays
 * on each design's own page and is read only when a design is selected.
 */
export const load: PageLoad = () => ({
	rows: designs.map((d) => ({
		slug: d.slug,
		title: d.title,
		kind: d.kind,
		domain: d.domain,
		difficulty: d.difficulty,
		lede: d.lede,
		components: d.components,
		patterns: d.patterns,
	})),
});
