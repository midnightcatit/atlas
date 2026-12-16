/**
 * The system designs: classic "design a system" problems, each worked through the
 * way a senior engineer would on a whiteboard, requirements first, then the API,
 * the data model, the scaling, and the failure modes, with the parts linked back
 * to the modules and the journeys. The data lives one file per kind, and this
 * module is the barrel: the catalogue in its published order and the lookups
 * over it. Nothing here renames a slug or changes a design.
 */
import type { Design } from './designs/types.ts';
import {
	rateLimiter,
	newsFeed,
	chat,
	metricsPipeline,
	paymentSystem,
	search,
	uniqueIdGenerator,
	webCrawler,
	notificationService,
	autocomplete,
} from './designs/products.ts';
import { consistentHashing, replicationAndPartitioning } from './designs/patterns.ts';
import { redis } from './designs/components.ts';

export * from './designs/types.ts';

export const designs: Design[] = [
	rateLimiter,
	newsFeed,
	chat,
	metricsPipeline,
	paymentSystem,
	search,
	consistentHashing,
	uniqueIdGenerator,
	webCrawler,
	notificationService,
	autocomplete,
	replicationAndPartitioning,
	redis,
];

export function findDesign(slug: string): Design | undefined {
	return designs.find((d) => d.slug === slug);
}

/**
 * The designs that render on the new template, that is, the ones that opted in
 * with a `graph`. Everything else keeps the older prose page. The browse
 * workspace, the dependency map, and the length check all read this list, so a
 * design moves to the new template by gaining a graph, and nothing else.
 */
export function templatedDesigns(): Design[] {
	return designs.filter((d) => Boolean(d.graph));
}
