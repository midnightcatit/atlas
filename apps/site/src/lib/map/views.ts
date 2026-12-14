import { allModules, tracks } from '@m2m/curriculum';
import type { GraphView } from '$lib/components/diagram/types';

/**
 * Build the course map from the spine. Track nodes contain module nodes, and each
 * module node points at its page. This is the top of the concept map hierarchy:
 * the course, then a track, then a module, then the module's own concepts.
 */
export function courseView(): GraphView {
	const nodes = [
		...tracks.map((t) => ({
			id: `track:${t.slug}`,
			label: t.title,
			kind: 'system' as const,
			note: t.lede,
		})),
		...allModules.map((m) => ({
			id: `module:${m.id}`,
			label: `${m.id} · ${m.title.split(':')[0]}`,
			kind: 'concept' as const,
			note: m.summary,
			href: `/${m.track.slug}/${m.slug}`,
		})),
	];

	const edges = allModules.map((m) => ({
		from: `track:${m.track.slug}`,
		to: `module:${m.id}`,
		kind: 'contains' as const,
	}));

	return {
		id: 'course',
		title: 'The course as one map',
		lede: 'Every track and the modules it holds. Click a node to see what it is, and a module to open it.',
		direction: 'LR',
		nodes,
		edges,
	};
}

/**
 * A track map: one track's modules, in spine order, each pointing at its page.
 */
export function trackView(slug: string): GraphView | null {
	const track = tracks.find((t) => t.slug === slug);
	if (!track) return null;
	const nodes = track.modules.map((m) => ({
		id: `module:${m.id}`,
		label: `${m.id} · ${m.title.split(':')[0]}`,
		kind: 'concept' as const,
		note: m.summary,
		href: `/${track.slug}/${m.slug}`,
	}));
	const edges = track.modules.slice(1).map((m, i) => ({
		from: `module:${track.modules[i]!.id}`,
		to: `module:${m.id}`,
		kind: 'feeds' as const,
		label: 'leads to',
	}));
	return {
		id: `track:${track.slug}`,
		title: track.title,
		lede: track.lede,
		direction: 'LR',
		nodes,
		edges,
	};
}
