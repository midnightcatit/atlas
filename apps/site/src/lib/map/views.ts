import type { GraphEdge, GraphView } from '$lib/components/diagram/types';
import { visibleModules, visibleTracks } from '$lib/visible';
import { findModule } from '@m2m/curriculum';
import type { Viewer } from '$lib/gated';

/**
 * The concept-map views. Three layers, like the study atlas: the whole course,
 * then a track, then a module. Each layer is its own map, opened by clicking a
 * node, so no map is ever a wall of fifty nodes. Every view is built from the
 * reader's visible curriculum, so a private module is never drawn for someone
 * who may not open it.
 *
 * The edges carry meaning rather than a list order. A track is drawn from its
 * modules' declared prerequisites, so an arrow runs from the module a reader
 * must finish to the one that builds on it, and the course is drawn the same
 * way at the level of tracks. Where a module names no prerequisite inside its
 * track, a single "leads to" edge keeps the reading order rather than leaving
 * the node stranded.
 */

/** The node kind for a track, by what the track is about. */
function trackKind(slug: string): GraphView['nodes'][number]['kind'] {
	switch (slug) {
		case 'foundations':
			return 'concept';
		case 'systems':
			return 'system';
		case 'low-latency':
			return 'technique';
		case 'quant':
			return 'number';
		case 'physical':
			return 'protocol';
		default:
			return 'service';
	}
}

/** The course as one map: the tracks, with what feeds what, in changes. */
export function courseOverview(viewer: Viewer): GraphView {
	const tracks = visibleTracks(viewer);
	const nodes = tracks.map((t) => ({
		id: `track:${t.slug}`,
		label: `${t.title} · ${t.modules.filter((m) => m.status === 'built').length}/${t.modules.length}`,
		kind: trackKind(t.slug),
		note: t.lede,
		childGraphId: `track-${t.slug}`,
	}));

	// Where each module lives, so a prerequisite can be traced to its track.
	const visibleIds = new Set(visibleModules(viewer).map((m) => m.id));
	const trackByModule = new Map<string, string>();
	for (const t of tracks) {
		for (const m of t.modules) trackByModule.set(m.id, t.slug);
	}

	const seen = new Set<string>();
	const edges: GraphEdge[] = [];
	const add = (from: string, to: string, kind: GraphEdge['kind'], label: string) => {
		if (from === to) return;
		const key = `${from}->${to}`;
		if (seen.has(key)) return;
		seen.add(key);
		edges.push({ from: `track:${from}`, to: `track:${to}`, kind, label });
	};

	// One edge per cross-track prerequisite: a track that has to be read before
	// another. The direction is the dependency, so it reads "the target builds
	// on the source".
	for (const t of tracks) {
		for (const m of t.modules) {
			for (const req of m.requires ?? []) {
				if (!visibleIds.has(req)) continue;
				const fromSlug = trackByModule.get(req);
				if (!fromSlug || fromSlug === t.slug) continue;
				add(fromSlug, t.slug, 'depends', 'builds on');
			}
		}
	}

	// The on-ramp is the floor of the whole spine, the one hand-written edge.
	const present = new Set(tracks.map((t) => t.slug));
	if (present.has('on-ramp') && present.has('foundations')) {
		add('on-ramp', 'foundations', 'feeds', 'leads to');
	}

	return {
		id: 'course',
		title: 'The course as one map',
		lede: 'Every track, and what each one assumes. An arrow runs from a track to the one that builds on it, so the ones with no arrow coming in are the places to start.',
		direction: 'auto',
		nodes,
		edges,
	};
}

/** A track map: its modules, wired from their prerequisites rather than the list. */
export function trackView(slug: string, viewer: Viewer): GraphView | null {
	const track = visibleTracks(viewer).find((t) => t.slug === slug);
	if (!track) return null;

	const visibleIds = new Set(visibleModules(viewer).map((m) => m.id));
	const inTrack = new Set(track.modules.map((m) => m.id));

	const nodes = track.modules.map((m) => {
		// Only the prerequisites from another track are named in the note; the
		// ones inside this track are drawn as the map's edges.
		const outside = (m.requires ?? [])
			.filter((id) => visibleIds.has(id) && !inTrack.has(id))
			.map((id) => findModule(id)?.title.split(':')[0])
			.filter((t): t is string => !!t);
		const note = outside.length
			? `${m.summary} Read first, from another track: ${outside.join(', ')}.`
			: m.summary;
		return {
			id: `module:${m.id}`,
			label: `${m.id} · ${m.title.split(':')[0]}`,
			kind: 'concept' as const,
			note,
			href: `/${track.slug}/${m.slug}`,
		};
	});

	const edges: GraphEdge[] = [];
	const hasIncoming = new Set<string>();
	for (const m of track.modules) {
		for (const req of m.requires ?? []) {
			if (!inTrack.has(req) || !visibleIds.has(req)) continue;
			edges.push({
				from: `module:${req}`,
				to: `module:${m.id}`,
				kind: 'depends',
				label: 'builds on',
			});
			hasIncoming.add(m.id);
		}
	}
	// A module that names no prerequisite inside this track still reads after
	// the one before it, so give it the single edge the list implies.
	track.modules.slice(1).forEach((m, i) => {
		if (hasIncoming.has(m.id)) return;
		const prev = track.modules[i]!;
		edges.push({ from: `module:${prev.id}`, to: `module:${m.id}`, kind: 'feeds', label: 'leads to' });
	});

	return {
		id: `track-${track.slug}`,
		title: track.title,
		lede: `${track.lede} Every arrow is what a module assumes: read the one it starts from first. A module with no arrow pointing in is a place you can begin.`,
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
