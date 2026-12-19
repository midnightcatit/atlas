import { describe, expect, it } from 'vitest';
import {
	cornersFromPath,
	easeInOut,
	focusZoom,
	pointAtProgress,
	polylineLength,
	rideTiming,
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

describe('easeInOut', () => {
	it('pins the ends and the middle', () => {
		expect(easeInOut(0)).toBe(0);
		expect(easeInOut(1)).toBe(1);
		expect(easeInOut(0.5)).toBeCloseTo(0.5, 9);
	});

	it('is symmetric about the middle', () => {
		for (const t of [0.1, 0.25, 0.4, 0.6, 0.75, 0.9]) {
			expect(easeInOut(t) + easeInOut(1 - t)).toBeCloseTo(1, 9);
		}
	});

	it('starts slow: below a linear ramp in the first half, above it in the second', () => {
		// This is the point of the ease: real distance per frame is small at the
		// ends and large in the middle, so a dropped frame near a stop is a small
		// step rather than a leap.
		expect(easeInOut(0.25)).toBeLessThan(0.25);
		expect(easeInOut(0.75)).toBeGreaterThan(0.75);
	});

	it('rises monotonically', () => {
		let prev = -1;
		for (let i = 0; i <= 20; i++) {
			const v = easeInOut(i / 20);
			expect(v).toBeGreaterThanOrEqual(prev);
			prev = v;
		}
	});

	it('clamps a progress outside the ride', () => {
		expect(easeInOut(-2)).toBe(0);
		expect(easeInOut(3)).toBe(1);
		expect(easeInOut(Number.NaN)).toBe(0);
	});
});

describe('pointAtProgress', () => {
	const L: Point[] = [
		{ x: 0, y: 0 },
		{ x: 10, y: 0 },
		{ x: 10, y: 10 },
	];
	// Arc length 20: 10 along the first leg, 10 up the second.

	it('reads a fraction of the arc length, riding the corner', () => {
		approx(pointAtProgress(L, 0), 0, 0);
		approx(pointAtProgress(L, 0.25), 5, 0);
		approx(pointAtProgress(L, 0.5), 10, 0);
		approx(pointAtProgress(L, 0.75), 10, 5);
		approx(pointAtProgress(L, 1), 10, 10);
	});

	it('clamps a progress outside the line to its ends', () => {
		approx(pointAtProgress(L, -1), 0, 0);
		approx(pointAtProgress(L, 2), 10, 10);
		approx(pointAtProgress(L, Number.NaN), 0, 0);
	});

	it('keeps the end of a straight line exactly', () => {
		approx(
			pointAtProgress(
				[
					{ x: 0, y: 0 },
					{ x: 10, y: 0 },
				],
				1,
			),
			10,
			0,
		);
	});

	it('collapses a repeated corner before measuring', () => {
		approx(
			pointAtProgress(
				[
					{ x: 0, y: 0 },
					{ x: 0, y: 0 },
					{ x: 10, y: 0 },
				],
				0.5,
			),
			5,
			0,
		);
	});

	it('reads a safe point for a missing or empty line', () => {
		expect(pointAtProgress([], 0.5)).toEqual({ x: 0, y: 0 });
		expect(pointAtProgress([{ x: 4, y: 9 }], 0.5)).toEqual({ x: 4, y: 9 });
	});
});

describe('rideTiming', () => {
	it('floors a short hop at minMs and caps a long one at maxMs', () => {
		expect(rideTiming(10, 0).ms).toBe(320);
		expect(rideTiming(100000, 0).ms).toBe(900);
	});

	it('scales the ride with the pan distance between the ends', () => {
		const opts = { minMs: 0, maxMs: 1000, msPerUnit: 2, msPerZoom: 0, zoomLead: 0 };
		expect(rideTiming(200, 0, opts).ms).toBe(400);
	});

	it('adds for a zoom change, using its magnitude', () => {
		const opts = { minMs: 0, maxMs: 1000, msPerUnit: 0, msPerZoom: 100, zoomLead: 0 };
		expect(rideTiming(0, 2, opts).ms).toBe(200);
		expect(rideTiming(0, -2, opts).ms).toBe(200);
	});

	it('runs the zoom on a shorter clock so the two do not settle together', () => {
		const timing = rideTiming(400, 1, {
			minMs: 0,
			maxMs: 1000,
			msPerUnit: 2,
			msPerZoom: 0,
			zoomLead: 0.2,
		});
		expect(timing.ms).toBe(800);
		expect(timing.zoomMs).toBe(640);
		expect(timing.zoomMs).toBeLessThan(timing.ms);
	});

	it('never returns a non-positive zoom clock', () => {
		expect(
			rideTiming(0, 0, { minMs: 1, maxMs: 1, msPerUnit: 0, msPerZoom: 0, zoomLead: 0.9 }).zoomMs,
		).toBe(1);
	});

	it('treats a non-finite distance as no pan', () => {
		const opts = { minMs: 0, maxMs: 1000, msPerUnit: 2, msPerZoom: 0, zoomLead: 0 };
		expect(rideTiming(Number.NaN, 0, opts).ms).toBe(0);
	});
});

describe('focusZoom', () => {
	it('lets the node take a third of the canvas width', () => {
		expect(focusZoom({ nodeWidth: 200, canvasWidth: 1200, max: 8 })).toBeCloseTo(2, 9);
	});

	it('holds the zoom between the floor and the map max', () => {
		expect(focusZoom({ nodeWidth: 100, canvasWidth: 6000, max: 4 })).toBe(4);
		expect(focusZoom({ nodeWidth: 200, canvasWidth: 100, max: 8 })).toBe(1);
	});

	it('reads larger on a wider canvas, the fullscreen win', () => {
		const page = focusZoom({ nodeWidth: 220, canvasWidth: 1080, max: 8 });
		const full = focusZoom({ nodeWidth: 220, canvasWidth: 1440, max: 8 });
		expect(full).toBeGreaterThan(page);
	});

	it('honours a custom fraction and floor', () => {
		expect(focusZoom({ nodeWidth: 100, canvasWidth: 1000, fraction: 0.5, max: 8 })).toBeCloseTo(
			5,
			9,
		);
		expect(focusZoom({ nodeWidth: 100, canvasWidth: 10, min: 0.5, max: 8 })).toBe(0.5);
	});

	it('falls back to the floor when the node box is not measured', () => {
		expect(focusZoom({ nodeWidth: 0, canvasWidth: 1200, max: 8 })).toBe(1);
	});
});
