import { allModules, tracks } from '@m2m/curriculum';
import type { GraphView } from '$lib/components/diagram/types';

/**
 * The concept-map views. Three layers, like the study atlas: the whole course,
 * then a track, then a module. Each layer is its own map, opened by clicking a
 * node, so no map is ever a wall of fifty nodes.
 */

/** The course as one map: the eight tracks, with what feeds what. */
export function courseOverview(): GraphView {
	const nodes = tracks.map((t) => {
		const kind =
			t.slug === 'foundations'
				? ('concept' as const)
				: t.slug === 'systems'
					? ('system' as const)
					: t.slug === 'low-latency'
						? ('technique' as const)
						: t.slug === 'quant'
							? ('number' as const)
							: t.slug === 'physical'
								? ('protocol' as const)
								: ('service' as const);
		return {
			id: `track:${t.slug}`,
			label: `${t.title} · ${t.modules.filter((m) => m.status === 'built').length}/${t.modules.length}`,
			kind,
			note: t.lede,
			childGraphId: `track-${t.slug}`,
		};
	});

	const id = (slug: string) => `track:${slug}`;
	const edges = [
		...tracks.slice(1).map((t, i) => ({
			from: id(tracks[i]!.slug),
			to: id(t.slug),
			kind: 'feeds' as const,
			label: 'builds on',
		})),
		{ from: id('foundations'), to: id('physical'), kind: 'extends' as const, label: 'below the wire' },
		{ from: id('low-latency'), to: id('quant'), kind: 'calls' as const, label: 'serves' },
		{ from: id('systems'), to: id('software'), kind: 'contains' as const, label: 'applied' },
	];

	return {
		id: 'course',
		title: 'The course as one map',
		lede: 'Every track, with the modules it holds inside. Click a track to drill into its modules.',
		direction: 'auto',
		nodes,
		edges,
	};
}

/** A track map: one track's modules, in spine order, each pointing at its page. */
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
		id: `track-${track.slug}`,
		title: track.title,
		lede: track.lede,
		direction: 'auto',
		nodes,
		edges,
	};
}

/** Resolve a map id, as linked from a node's childGraphId. */
export function findView(id: string): GraphView | null {
	if (id === 'course') return courseOverview();
	if (id.startsWith('track-')) return trackView(id.slice(6)) ?? null;
	return null;
}
