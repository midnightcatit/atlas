import { allModules, tracks, type PlacedModule, type Track } from '@m2m/curriculum';
import { mayViewPath, type Viewer } from './gated';

/**
 * The curriculum as a reader may see it. The private pages are gated server-side
 * by the Worker; this is the same rule on the client, so the navigation, the
 * concept map, the atlas and the module lists never name a page the reader may
 * not open. The rule is `mayViewPath`, which reads the path's tier and the
 * viewer's session, so the whole runtime track (admin only) hides from an
 * allowed reader who is not an admin, and the two gated pages hide from a reader
 * with no session. Adding a private page is one edit in one place.
 */

/** The site path for a module. */
export function modulePath(trackSlug: string, moduleSlug: string): string {
	return `/${trackSlug}/${moduleSlug}`;
}

/** Whether a module's page is open to the given viewer. */
function isVisible(trackSlug: string, moduleSlug: string, viewer: Viewer): boolean {
	return mayViewPath(modulePath(trackSlug, moduleSlug), viewer);
}

/**
 * The tracks to show. The private modules drop out unless the viewer may open
 * them, and a track left with no modules drops with them, so no group header
 * outlives the entries under it. The whole runtime track drops for a reader who
 * is not an admin, so the track is never named.
 */
export function visibleTracks(viewer: Viewer): Track[] {
	return tracks
		.map((track) => ({
			...track,
			modules: track.modules.filter((m) => isVisible(track.slug, m.slug, viewer)),
		}))
		.filter((track) => track.modules.length > 0);
}

/** Every module a viewer may be shown, in spine order. */
export function visibleModules(viewer: Viewer): PlacedModule[] {
	return allModules.filter((m) => isVisible(m.track.slug, m.slug, viewer));
}

/**
 * The module before and after the given one among those the viewer may see, so
 * the pager on a page never names a private neighbour.
 */
export function visibleNeighbours(
	viewer: Viewer,
	idOrSlug: string,
): { prev: PlacedModule | null; next: PlacedModule | null } {
	const list = visibleModules(viewer);
	const i = list.findIndex((m) => m.id === idOrSlug || m.slug === idOrSlug);
	if (i < 0) return { prev: null, next: null };
	return { prev: list[i - 1] ?? null, next: list[i + 1] ?? null };
}
