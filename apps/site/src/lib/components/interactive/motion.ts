import { browser } from '$app/environment';

/** True when the reader has asked for reduced motion. */
export function prefersReducedMotion(): boolean {
	if (!browser) return false;
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Animate a number from `from` to `to` over `ms`, calling `onFrame` with each
 * value. Returns a cancel function. Eased out, so it settles rather than stops.
 */
export function animateValue(
	from: number,
	to: number,
	ms: number,
	onFrame: (v: number) => void,
	onDone?: () => void,
): () => void {
	let raf = 0;
	let start = 0;
	const step = (ts: number) => {
		if (!start) start = ts;
		const p = Math.min(1, (ts - start) / ms);
		const eased = 1 - Math.pow(1 - p, 3);
		onFrame(from + (to - from) * eased);
		if (p < 1) raf = requestAnimationFrame(step);
		else onDone?.();
	};
	raf = requestAnimationFrame(step);
	return () => cancelAnimationFrame(raf);
}
