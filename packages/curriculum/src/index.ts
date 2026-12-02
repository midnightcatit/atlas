import { tracks } from './tracks';
import type { Module, Track } from './types';

export * from './types';
export * from './journeys';
export * from './projects';
export * from './designs';
export { tracks };

/** A module with the track it belongs to, for rendering without a second lookup. */
export interface PlacedModule extends Module {
	track: Track;
}

/** Every module in spine order. */
export const allModules: PlacedModule[] = tracks.flatMap((track) =>
	track.modules.map((m) => ({ ...m, track })),
);

/** Find a module by its id ("06") or its slug ("memory-hierarchy"). */
export function findModule(idOrSlug: string): PlacedModule | undefined {
	return allModules.find((m) => m.id === idOrSlug || m.slug === idOrSlug);
}

/** The site path for a module. */
export function moduleHref(m: Pick<PlacedModule, 'track' | 'slug'>): string {
	return `/${m.track.slug}/${m.slug}`;
}

/** The module before and after the given one, across track boundaries. */
export function neighbours(idOrSlug: string): {
	prev: PlacedModule | null;
	next: PlacedModule | null;
} {
	const i = allModules.findIndex((m) => m.id === idOrSlug || m.slug === idOrSlug);
	if (i < 0) return { prev: null, next: null };
	return { prev: allModules[i - 1] ?? null, next: allModules[i + 1] ?? null };
}
