import { describe, expect, it } from 'vitest';
import {
	cameraRide,
	cornersFromPath,
	polylineLength,
	sampleLine,
	samplePolyline,
	type Point,
} from './cameraPath';

const approx = (p: Point, x: number, y: number) => {
	expect(p.x).toBeCloseTo(x, 6);
	expect(p.y).toBeCloseTo(y, 6);
};

describe('sampleLine', () => {
	it('spaces points evenly along the line, both ends included', () => {
		const points = sampleLine({ x: 0, y: 0 }, { x: 10, y: 0 }, 5);
		expect(points).toHaveLength(3);
		approx(points[0]!, 0, 0);
		approx(points[1]!, 5, 0);
		approx(points[2]!, 10, 0);
	});

	it('keeps the end even when the spacing does not divide the length', () => {
		const points = sampleLine({ x: 0, y: 0 }, { x: 10, y: 0 }, 4);
		approx(points[points.length - 1]!, 10, 0);
		expect(points.map((p) => p.x)).toEqual([0, 4, 8, 10]);
	});
});

describe('samplePolyline', () => {
	it('rides the corners of an L by arc length', () => {
		const corners: Point[] = [
			{ x: 0, y: 0 },
			{ x: 10, y: 0 },
			{ x: 10, y: 10 },
		];
		const points = samplePolyline(corners, 5);
		expect(points.map((p) => [p.x, p.y])).toEqual([
			[0, 0],
			[5, 0],
			[10, 0],
			[10, 5],
			[10, 10],
		]);
	});

	it('collapses a repeated corner so no zero-length step is emitted', () => {
		const points = samplePolyline(
			[
				{ x: 0, y: 0 },
				{ x: 0, y: 0 },
				{ x: 6, y: 0 },
			],
			3,
		);
		expect(points.map((p) => p.x)).toEqual([0, 3, 6]);
	});
});

describe('polylineLength', () => {
	it('sums the segments of an L', () => {
		expect(
			polylineLength([
				{ x: 0, y: 0 },
				{ x: 3, y: 0 },
				{ x: 3, y: 4 },
			]),
		).toBe(7);
	});
});

describe('cornersFromPath', () => {
	it('reads an absolute move and line path', () => {
		expect(cornersFromPath('M0 0 L10 0 L10 10')).toEqual([
			{ x: 0, y: 0 },
			{ x: 10, y: 0 },
			{ x: 10, y: 10 },
		]);
	});

	it('reads a relative path with implicit line repeats', () => {
		expect(cornersFromPath('m0 0 l10 0 0 10')).toEqual([
			{ x: 0, y: 0 },
			{ x: 10, y: 0 },
			{ x: 10, y: 10 },
		]);
	});

	it('takes the end of a smooth-step bend as the corner', () => {
		const corners = cornersFromPath('M0 0L210 40Q 200,40 200,50L200 90');
		expect(corners).toEqual([
			{ x: 0, y: 0 },
			{ x: 210, y: 40 },
			{ x: 200, y: 50 },
			{ x: 200, y: 90 },
		]);
	});

	it('reads horizontal and vertical steps', () => {
		expect(cornersFromPath('M0 0 H30 V20')).toEqual([
			{ x: 0, y: 0 },
			{ x: 30, y: 0 },
			{ x: 30, y: 20 },
		]);
	});
});

describe('cameraRide', () => {
	const opts = { speed: 1, capMs: 450, minMs: 0, frameMs: 50, straightMs: 100 };

	it('rides the whole line, ends on the destination, and is not capped', () => {
		const destination: Point = { x: 200, y: 0 };
		const ride = cameraRide([{ x: 0, y: 0 }, destination], opts);
		expect(ride.capped).toBe(false);
		expect(ride.ms).toBeCloseTo(200, 6);
		expect(ride.centers[0]).toEqual({ x: 0, y: 0 });
		expect(ride.centers[ride.centers.length - 1]).toEqual(destination);
		// Every centre sits on the line.
		for (const c of ride.centers) expect(c.y).toBe(0);
	});

	it('caps a long line, rides the part it can, then cuts straight in', () => {
		const destination: Point = { x: 5000, y: 0 };
		const ride = cameraRide([{ x: 0, y: 0 }, destination], opts);
		expect(ride.capped).toBe(true);
		expect(ride.ms).toBe(450);
		expect(ride.centers[ride.centers.length - 1]).toEqual(destination);
		// The line is only ridden up to speed * (cap - straight): 350 of 5000.
		const lastRide = ride.centers.reduce(
			(far, c) => (c.x <= 350 + 1e-6 ? Math.max(far, c.x) : far),
			0,
		);
		expect(lastRide).toBeGreaterThan(300);
		expect(lastRide).toBeLessThanOrEqual(350 + 1e-6);
	});

	it('handles a line with bends by riding corner to corner', () => {
		const ride = cameraRide(
			[
				{ x: 0, y: 0 },
				{ x: 50, y: 0 },
				{ x: 50, y: 50 },
			],
			opts,
		);
		expect(ride.capped).toBe(false);
		expect(ride.centers[ride.centers.length - 1]).toEqual({ x: 50, y: 50 });
		// A sample lands at the corner, so the ride turns there rather than cutting it.
		expect(ride.centers.some((c) => c.x === 50 && c.y === 0)).toBe(true);
	});
});
