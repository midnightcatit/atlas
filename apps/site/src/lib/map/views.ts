import type { GraphView } from '$lib/components/diagram/types';
import { visibleModules, visibleTracks } from '$lib/visible';
import { findModule } from '@m2m/curriculum';
import type { Viewer } from '$lib/gated';

/**
 * The concept-map views. Three layers, like the study atlas: the whole course,
 * then a track, then a module. Each layer is its own map, opened by clicking a
 * node, so no map is ever a wall of fifty nodes. Every view is built from the
 * reader's visible curriculum, so a private module is never drawn for someone
 * who may not open it.
 */

/** The course as one map: the eight tracks, with what feeds what. */
export function courseOverview(viewer: Viewer): GraphView {
	const tracks = visibleTracks(viewer);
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
	const present = new Set(tracks.map((t) => t.slug));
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
	].filter((e) => present.has(e.from.slice('track:'.length)) && present.has(e.to.slice('track:'.length)));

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
export function trackView(slug: string, viewer: Viewer): GraphView | null {
	const track = visibleTracks(viewer).find((t) => t.slug === slug);
	if (!track) return null;

	const visibleIds = new Set(visibleModules(viewer).map((m) => m.id));
	const nodes = track.modules.map((m) => {
		// The floor, on the node that opens the module, named only for a page the
		// reader may open.
		const prereqTitles = (m.requires ?? [])
			.filter((id) => visibleIds.has(id))
			.map((id) => findModule(id)?.title.split(':')[0])
			.filter((t): t is string => !!t);
		const note = prereqTitles.length
			? `${m.summary} Read first: ${prereqTitles.join(', ')}.`
			: m.summary;
		return {
			id: `module:${m.id}`,
			label: `${m.id} · ${m.title.split(':')[0]}`,
			kind: 'concept' as const,
			note,
			href: `/${track.slug}/${m.slug}`,
		};
	});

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
export function findView(id: string, viewer: Viewer): GraphView | null {
	if (id === 'course') return courseOverview(viewer);
	if (id.startsWith('track-')) return trackView(id.slice(6), viewer) ?? null;
	return null;
}
