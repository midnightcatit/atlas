import type { Track } from '@m2m/curriculum';

/**
 * The radial layout for the concept map. Pure and deterministic: given the spine,
 * it returns every node and link with a position, so the map cannot drift from
 * the curriculum and the geometry can be tested without a browser.
 *
 * Tracks sit on an inner ring, one even angular sector each, starting at the top.
 * A track's modules sit on an outer ring, spread across that sector. The root is
 * the origin.
 */

export type NodeKind = 'root' | 'track' | 'module';

export interface MapNode {
	id: string;
	name: string;
	route: string | null;
	track: string;
	kind: NodeKind;
	x: number;
	y: number;
}

export interface MapLink {
	from: string;
	to: string;
	track: string;
	d: string;
}

export interface Mindmap {
	nodes: MapNode[];
	links: MapLink[];
	/** The radius to use as the SVG viewBox half-extent, labels included. */
	extent: number;
}

export interface MindmapOptions {
	/** Inner ring radius, where track nodes sit. */
	trackRadius?: number;
	/** Outer ring radius, where module nodes sit. */
	moduleRadius?: number;
}

const TAU = Math.PI * 2;

function line(x1: number, y1: number, x2: number, y2: number): string {
	return `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** A quadratic curve that bows outward from the radial direction. */
function curve(x1: number, y1: number, x2: number, y2: number): string {
	const mx = (x1 + x2) / 2;
	const my = (y1 + y2) / 2;
	const nx = -(y2 - y1);
	const ny = x2 - x1;
	const len = Math.hypot(nx, ny) || 1;
	const cx = mx + (nx / len) * 34;
	const cy = my + (ny / len) * 34;
	return `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function buildMindmap(tracks: Track[], opts: MindmapOptions = {}): Mindmap {
	const trackRadius = opts.trackRadius ?? 150;
	const moduleRadius = opts.moduleRadius ?? 320;
	const count = Math.max(tracks.length, 1);
	const span = TAU / count;

	const nodes: MapNode[] = [
		{ id: 'root', name: 'metal to market', route: '/', track: 'root', kind: 'root', x: 0, y: 0 },
	];
	const links: MapLink[] = [];

	tracks.forEach((track, t) => {
		// Start the first sector at the top and go clockwise.
		const start = t * span - Math.PI / 2;
		const mid = start + span / 2;
		const trackId = `track:${track.slug}`;
		const tx = Math.cos(mid) * trackRadius;
		const ty = Math.sin(mid) * trackRadius;

		nodes.push({
			id: trackId,
			name: track.title,
			route: `/${track.slug}`,
			track: track.slug,
			kind: 'track',
			x: tx,
			y: ty,
		});
		links.push({ from: 'root', to: trackId, track: track.slug, d: line(0, 0, tx, ty) });

		const n = Math.max(track.modules.length, 1);
		track.modules.forEach((m, i) => {
			const angle = start + span * ((i + 0.5) / n);
			const mx = Math.cos(angle) * moduleRadius;
			const my = Math.sin(angle) * moduleRadius;
			const id = `module:${m.id}`;
			nodes.push({
				id,
				name: m.title,
				route: `/${track.slug}/${m.slug}`,
				track: track.slug,
				kind: 'module',
				x: mx,
				y: my,
			});
			links.push({ from: trackId, to: id, track: track.slug, d: curve(tx, ty, mx, my) });
		});
	});

	return { nodes, links, extent: moduleRadius + 120 };
}
