import { describe, it, expect } from 'vitest';
import { placeAnnotation, annotationClears } from './annotationPlacement';
import type { Box } from './labelPlacement';

function overlaps(a: Box, b: Box): boolean {
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function boxAt(spot: { x: number; y: number }, own: { w: number; h: number }): Box {
	return { x: spot.x, y: spot.y, w: own.w, h: own.h };
}

describe('placeAnnotation', () => {
	it('sits to the right of the store when that side is clear', () => {
		const store: Box = { x: 0, y: 0, w: 144, h: 92 };
		const spot = placeAnnotation(store, { w: 158, h: 53 }, [store]);

		expect(spot.x).toBe(144 + 44);
		expect(spot.y).toBe((92 - 53) / 2);
	});

	it('moves off a node in the next band instead of overlapping it', () => {
		// The store, a node to its right in the next band, and a node below it.
		const store: Box = { x: 0, y: 0, w: 144, h: 92 };
		const right: Box = { x: 176, y: 0, w: 200, h: 92 };
		const below: Box = { x: -20, y: 140, w: 200, h: 92 };
		const nodes = [store, right, below];
		const own = { w: 240, h: 66 };

		const spot = placeAnnotation(store, own, nodes);
		const placed = boxAt(spot, own);

		for (const node of nodes) expect(overlaps(placed, node)).toBe(false);
		// It did not stay in the band the store shares with the right node.
		expect(spot.x).not.toBe(store.x + store.w + 44);
	});

	it('falls past the right edge of the whole graph when no side clears', () => {
		const store: Box = { x: 100, y: 100, w: 100, h: 100 };
		const own = { w: 200, h: 60 };
		// Wall the store in on every side.
		const nodes = [
			store,
			{ x: 244, y: 0, w: 100, h: 300 },
			{ x: -100, y: 0, w: 100, h: 300 },
			{ x: 0, y: 244, w: 300, h: 100 },
			{ x: 0, y: -100, w: 300, h: 100 },
		];

		const spot = placeAnnotation(store, own, nodes);
		const placed = boxAt(spot, own);

		for (const node of nodes) expect(overlaps(placed, node)).toBe(false);
	});

	it('keeps a candidate that clears every node and rejects one that does not', () => {
		const nodes: Box[] = [{ x: 0, y: 0, w: 100, h: 100 }];
		expect(annotationClears({ x: 160, y: 0 }, { w: 80, h: 40 }, nodes)).toBe(true);
		expect(annotationClears({ x: 40, y: 40 }, { w: 80, h: 40 }, nodes)).toBe(false);
	});
});
