/**
 * The system designs: classic "design a system" problems, worked through the way
 * a senior engineer would on a whiteboard, requirements first, then the API, the
 * data model, the scaling, and the failure modes, with the parts linked back to
 * the modules and the journeys. The data lives one file per kind, and this module
 * is the barrel: the catalogue in its published order and the lookups over it.
 *
 * The catalogue order is fixed here and future batches never edit this file: the
 * kind files export one array each, and the barrel concatenates them in the order
 * products, components, patterns. A new design is added to its kind file's array,
 * and the order here follows for free.
 */
import type { Design } from './designs/types.ts';
import { products } from './designs/products.ts';
import { components } from './designs/components.ts';
import { patterns } from './designs/patterns.ts';

export * from './designs/types.ts';

export const designs: Design[] = [...products, ...components, ...patterns];

export function findDesign(slug: string): Design | undefined {
	return designs.find((d) => d.slug === slug);
}

/**
 * Whether a design renders on the new template. A design opts in by carrying a
 * `graph` (its map is the hero), and a pattern opts in by kind, because a pattern
 * is a concept with no map of its own: it still shows the spine, the deep-dive
 * ladder, and the three anchors, just with no hero map. Everything else keeps the
 * older prose page. The browse workspace and the length check both read this.
 */
export function isTemplated(design: Design): boolean {
	return Boolean(design.graph) || design.kind === 'pattern';
}

/** The designs that render on the new template. */
export function templatedDesigns(): Design[] {
	return designs.filter(isTemplated);
}
