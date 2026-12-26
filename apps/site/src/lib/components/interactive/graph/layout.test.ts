import { describe, expect, it } from 'vitest';
import { layout } from './layout';

describe('layout', () => {
	it('returns nothing for an empty vertex list', () => {
		expect(layout([]).positions).toEqual([]);
	});

	it('puts a single vertex at the centre', () => {
		const l = layout(['A']);
		expect(l.positions[0]).toMatchObject({ id: 'A', x: l.width / 2, y: l.height / 2 });
	});

	it('spreads three or more evenly around a circle', () => {
		const l = layout(['A', 'B', 'C', 'D', 'E']);
		const cx = l.width / 2;
		const cy = l.height / 2;
		const radii = l.positions.map((p) => Math.hypot(p.x - cx, p.y - cy));
		for (const r of radii) expect(r).toBeCloseTo(radii[0]!, 6);
		// Even spacing: each vertex is the same step from the last.
		const angles = l.positions.map((p) => Math.atan2(p.y - cy, p.x - cx));
		const gaps = angles.map((a, i) => a - angles[(i + angles.length - 1) % angles.length]!);
		const normalised = gaps.map((g) => (g < 0 ? g + 2 * Math.PI : g));
		for (const g of normalised) expect(g).toBeCloseTo((2 * Math.PI) / 5, 6);
	});

	it('starts at the top, so the first vertex has the smallest y', () => {
		const l = layout(['A', 'B', 'C', 'D']);
		const first = l.positions[0]!;
		for (const p of l.positions) expect(first.y).toBeLessThanOrEqual(p.y);
	});

	it('is deterministic: the same input gives the same positions', () => {
		expect(layout(['A', 'B', 'C'])).toEqual(layout(['A', 'B', 'C']));
	});
});
