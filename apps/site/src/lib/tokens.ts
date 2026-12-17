/**
 * Small helpers over the CSS custom properties in app.css. The colours live in
 * CSS so the theme switch is one attribute; this file only maps names to slots so
 * a track or a chart keeps a stable colour across the site.
 */

/** One stable chart slot per track slug. */
export const TRACK_SLOT: Record<string, number> = {
	foundations: 4, // jade
	systems: 8, // slate
	'low-latency': 5, // copper
	quant: 3, // violet
	physical: 6, // gold
	software: 2, // azure
	cloud: 1, // cyan
	'mental-model': 7, // rose
	runtime: 8, // slate, the systems register
};

/** The CSS colour a track draws in, everywhere it appears. */
export function trackColor(slug: string): string {
	return `var(--chart-${TRACK_SLOT[slug] ?? 1})`;
}

/** A categorical chart colour by zero-based index, cycling the eight slots. */
export function chartColor(index: number): string {
	return `var(--chart-${(index % 8) + 1})`;
}
