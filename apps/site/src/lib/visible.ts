import { allModules, tracks, type PlacedModule, type Track } from '@m2m/curriculum';
import { isGatedPath } from './gated';

/**
 * The curriculum as a reader may see it. The private pages are gated server-side
 * by the Worker; this is the same rule on the client, so the navigation, the
 * concept map, the atlas and the module lists never name a page the reader may
 * not open. The hidden set is GATED_PATHS, read through isGatedPath, so adding a
 * private page is one edit in one place.
 */

/** The site path for a module. */
export function modulePath(trackSlug: string, moduleSlug: string): string {
	return `/${trackSlug}/${moduleSlug}`;
}

/** Whether a module's page is open to every reader. */
function isPublic(trackSlug: string, moduleSlug: string): boolean {
	return !isGatedPath(modulePath(trackSlug, moduleSlug));
}

/**
 * The tracks to show. The private modules drop out unless the session is
 * allowed, and a track left with no modules drops with them, so no group header
 * outlives the entries under it.
 */
export function visibleTracks(allowed: boolean): Track[] {
	if (allowed) return tracks;
	return tracks
		.map((track) => ({
			...track,
			modules: track.modules.filter((m) => isPublic(track.slug, m.slug)),
		}))
		.filter((track) => track.modules.length > 0);
}

/** Every module a reader may be shown, in spine order. */
export function visibleModules(allowed: boolean): PlacedModule[] {
	if (allowed) return allModules;
	return allModules.filter((m) => isPublic(m.track.slug, m.slug));
}

/**
 * The module before and after the given one among those the reader may see, so
 * the pager on a public page never names a private neighbour.
 */
export function visibleNeighbours(
	allowed: boolean,
	idOrSlug: string,
): { prev: PlacedModule | null; next: PlacedModule | null } {
	const list = visibleModules(allowed);
	const i = list.findIndex((m) => m.id === idOrSlug || m.slug === idOrSlug);
	if (i < 0) return { prev: null, next: null };
	return { prev: list[i - 1] ?? null, next: list[i + 1] ?? null };
}
