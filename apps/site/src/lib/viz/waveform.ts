/**
 * Geometry for the site's signature element: a digital waveform, the way a logic
 * analyser draws a signal. Kept pure and separate from the SVG so the shape can
 * be tested without a browser.
 */

/** The bits of `value`, most significant first, as an array of 0/1 length `bits`. */
export function toBits(value: number, bits: number): number[] {
	const out: number[] = [];
	for (let i = bits - 1; i >= 0; i--) {
		out.push((value >> i) & 1);
	}
	return out;
}

export interface WaveformOptions {
	/** Horizontal pixels per bit. */
	cell: number;
	/** The y for a high level (1). */
	high: number;
	/** The y for a low level (0). */
	low: number;
	/** Horizontal pixels of slope on each transition. Defaults to a fifth of a cell. */
	edge?: number;
}

/**
 * An SVG path for a digital waveform, one bit per cell, with sloped rising and
 * falling edges so it reads as a signal rather than a bar chart.
 */
export function waveformPath(bits: number[], opts: WaveformOptions): string {
	if (bits.length === 0) return '';
	const { cell, high, low, edge = cell * 0.18 } = opts;
	const y = (v: number) => (v ? high : low);
	let d = `M 0 ${y(bits[0]!)}`;
	for (let i = 0; i < bits.length; i++) {
		const v = bits[i]!;
		const next = bits[i + 1];
		const endX = (i + 1) * cell;
		if (next !== undefined && next !== v) {
			d += ` L ${endX - edge} ${y(v)} L ${endX} ${y(next)}`;
		} else {
			d += ` L ${endX} ${y(v)}`;
		}
	}
	return d;
}
