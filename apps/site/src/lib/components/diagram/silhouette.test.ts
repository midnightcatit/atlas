import { describe, expect, it } from 'vitest';
import { silhouette, type ShapeKey } from './silhouette';

const ROLES: ShapeKey[] = [
	'client',
	'service',
	'store',
	'cache',
	'queue',
	'external',
	'annotation',
];

describe('silhouette', () => {
	it('never emits a broken path, at a normal size or a tiny one', () => {
		const sizes: [number, number][] = [
			[180, 64],
			[2, 2],
			[0, 0],
		];
		for (const role of ROLES) {
			for (const [w, h] of sizes) {
				const { outline, rim } = silhouette(role, w, h);
				expect(outline).not.toContain('NaN');
				expect(outline.length).toBeGreaterThan(0);
				if (rim !== undefined) expect(rim).not.toContain('NaN');
			}
		}
	});

	it('draws a store and a cache as a cylinder, not a rounded rectangle', () => {
		const { outline, rim } = silhouette('store', 180, 64);
		// The body curves at the top and the floor, and carries a separate lip.
		expect(outline).toContain('A');
		expect(rim).toBeDefined();
		expect(rim).toContain('A');
		// A service carries no rim and no elliptical arc, only corner curves.
		expect(silhouette('service', 180, 64).rim).toBeUndefined();
	});

	it('draws a queue as a slanted block: its top and bottom edges are offset', () => {
		const w = 200;
		const outline = silhouette('queue', w, 64).outline;
		// Four corners only, no curve.
		expect(outline).not.toContain('A');
		expect(outline).not.toContain('C');
		const [, topStartX] = outline.match(/M (\d+(?:\.\d+)?) 1/) ?? [];
		expect(Number(topStartX)).toBeGreaterThan(1);
	});

	it('draws a client as a pill, wider radius than the service corners', () => {
		const client = silhouette('client', 160, 44).outline;
		const service = silhouette('service', 160, 44).outline;
		// A capsule: the corner radius is half the height (21 here), not the
		// service's fixed 10.
		expect(client).toContain('A 21 21');
		expect(service).toContain('A 10 10');
	});
});
