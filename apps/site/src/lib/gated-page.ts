import { allModules, type PlacedModule } from '@m2m/curriculum';
import { error } from '@sveltejs/kit';

/**
 * The module a gated, non-prerendered route serves, found by its track and slug.
 * The route files are static (one per gated page), so they name their module here
 * rather than reading it from the URL params.
 */
export function gatedModule(trackSlug: string, moduleSlug: string): PlacedModule {
	const mod = allModules.find((m) => m.track.slug === trackSlug && m.slug === moduleSlug);
	if (!mod) error(404, 'No such module');
	return mod;
}
