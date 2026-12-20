/**
 * The whole-map fit zoom for a map that owns the screen. A contain fit shows the
 * whole map but leaves a wide drawing small; a cover fit fills both axes but
 * crops a wide drawing to its middle. This blends the width-fit and the
 * height-fit by their geometric mean, so neither axis is cropped much harder
 * than the other: a wide map then shows a good part of its width, and its ends,
 * rather than only its middle, while still drawing larger than the page. The
 * blend sits between a contain fit and a cover fit, so it is never smaller than
 * the map's own fit. Pure and I/O-free, so the fit math is cheap to test and
 * easy to read.
 */

export interface FullscreenFitOptions {
	/** The canvas width, in screen pixels. */
	viewportWidth: number;
	/** The canvas height, in screen pixels. */
	viewportHeight: number;
	/** The drawn extent width, in flow units. */
	mapWidth: number;
	/** The drawn extent height, in flow units. */
	mapHeight: number;
	/** Breathing room left around the drawing. Defaults to a little under full. */
	margin?: number;
	/** The map's own maximum zoom, so the fit never exceeds it. */
	maxZoom: number;
}

/**
 * The zoom a fullscreen whole-map fit settles at. It takes the geometric mean of
 * the width-fit and the height-fit and holds it under the map's maximum zoom. A
 * wide drawing then shows a good part of its width rather than only its middle.
 */
export function fullscreenFitZoom(opts: FullscreenFitOptions): number {
	const margin = opts.margin ?? 0.92;
	const fitW = opts.viewportWidth / opts.mapWidth;
	const fitH = opts.viewportHeight / opts.mapHeight;
	return Math.min(opts.maxZoom, Math.sqrt(fitW * fitH) * margin);
}
