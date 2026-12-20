import { describe, expect, it } from 'vitest';
import { fullscreenFitZoom } from './fitZoom';

describe('fullscreenFitZoom', () => {
	it('shows a good part of a wide map instead of cropping it to the middle', () => {
		// A wide drawing (the rate limiter map, 1485 by 264) on a 1440 by 900
		// fullscreen. The old height-fill fit zoomed to about 3.1 and showed only
		// the middle third of the width.
		const zoom = fullscreenFitZoom({
			viewportWidth: 1440,
			viewportHeight: 900,
			mapWidth: 1485,
			mapHeight: 264,
			maxZoom: 5,
		});
		const visibleWidthShare = 1440 / zoom / 1485;
		// The blend shows over half the width, and still draws larger than the
		// page's own contain fit.
		expect(visibleWidthShare).toBeGreaterThan(0.5);
		expect(zoom).toBeGreaterThan(1440 / 1485);
	});

	it('holds the fit under the map maximum zoom', () => {
		const zoom = fullscreenFitZoom({
			viewportWidth: 1440,
			viewportHeight: 900,
			mapWidth: 100,
			mapHeight: 100,
			maxZoom: 2,
		});
		expect(zoom).toBe(2);
	});
});
