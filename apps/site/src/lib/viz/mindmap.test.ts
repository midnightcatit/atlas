import { describe, expect, it } from 'vitest';
import { allModules, tracks } from '@m2m/curriculum';
import { buildMindmap } from './mindmap';

describe('buildMindmap', () => {
	const map = buildMindmap(tracks);

	it('has one root, one node per track, and one per module', () => {
		expect(map.nodes.filter((n) => n.kind === 'root')).toHaveLength(1);
		expect(map.nodes.filter((n) => n.kind === 'track')).toHaveLength(tracks.length);
		expect(map.nodes.filter((n) => n.kind === 'module')).toHaveLength(allModules.length);
	});

	it('links every track from the root and every module from its track', () => {
		expect(map.links).toHaveLength(tracks.length + allModules.length);
	});

	it('places modules on the outer ring and tracks on the inner ring', () => {
		const trackR = map.nodes.filter((n) => n.kind === 'track').map((n) => Math.hypot(n.x, n.y));
		const moduleR = map.nodes.filter((n) => n.kind === 'module').map((n) => Math.hypot(n.x, n.y));
		expect(trackR.every((r) => Math.abs(r - 150) < 1e-6)).toBe(true);
		expect(moduleR.every((r) => Math.abs(r - 320) < 1e-6)).toBe(true);
	});

	it('gives every non-root node a route', () => {
		for (const n of map.nodes) {
			if (n.kind !== 'root') expect(n.route).toMatch(/^\//);
		}
	});

	it('is deterministic', () => {
		expect(buildMindmap(tracks)).toEqual(map);
	});
});
