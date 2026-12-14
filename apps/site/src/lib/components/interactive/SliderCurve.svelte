<script lang="ts">
	import { animateValue, prefersReducedMotion } from './motion';

	/**
	 * The slider-and-curve primitive. A parameter drives one or more functions of
	 * that parameter, drawn as curves with a marker on each, and a live readout of
	 * the value at the current parameter. This is how "how Big O moves" works: change
	 * n and watch the numbers and the curves respond. A race button animates the
	 * parameter so the growth is felt, not just read.
	 */
	export interface CurveSeries {
		label: string;
		color: string;
		fn: (x: number) => number;
	}

	let {
		xMin,
		xMax,
		xScale = 'linear',
		xLabel = 'x',
		yScale = 'linear',
		yLabel = 'y',
		series,
		formatX = (x: number) => String(Math.round(x)),
		formatY = (y: number) => String(Math.round(y)),
		race = false,
		raceMs = 4200,
	}: {
		xMin: number;
		xMax: number;
		xScale?: 'linear' | 'log';
		xLabel?: string;
		yScale?: 'linear' | 'log';
		yLabel?: string;
		series: CurveSeries[];
		formatX?: (x: number) => string;
		formatY?: (y: number) => string;
		race?: boolean;
		raceMs?: number;
	} = $props();

	const W = 560;
	const H = 280;
	const PADL = 52;
	const PADR = 16;
	const PADT = 16;
	const PADB = 34;
	const plotW = W - PADL - PADR;
	const plotH = H - PADT - PADB;

	const toX = (t: number) =>
		xScale === 'log' ? xMin * Math.pow(xMax / xMin, t) : xMin + t * (xMax - xMin);
	const toT = (x: number) =>
		xScale === 'log'
			? Math.log(x / xMin) / Math.log(xMax / xMin)
			: (x - xMin) / (xMax - xMin);

	const samples = 120;
	const xs = $derived(Array.from({ length: samples + 1 }, (_, i) => toX(i / samples)));
	const yMaxRaw = $derived(Math.max(1, ...series.flatMap((s) => xs.map((x) => s.fn(x)))));
	const yMinRaw = $derived(
		yScale === 'log'
			? Math.max(1, Math.min(...series.flatMap((s) => xs.map((x) => Math.max(1, s.fn(x))))))
			: 0,
	);

	const sx = (x: number) => PADL + toT(x) * plotW;
	const sy = (y: number) => {
		if (yScale === 'log') {
			const lo = Math.log10(Math.max(1, yMinRaw));
			const hi = Math.log10(Math.max(10, yMaxRaw));
			return PADT + plotH - ((Math.log10(Math.max(1, y)) - lo) / (hi - lo)) * plotH;
		}
		return PADT + plotH - (y / yMaxRaw) * plotH;
	};
	const path = (fn: (x: number) => number) =>
		xs
			.map((x, i) => `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`)
			.join(' ');

	// Gridlines and axis labels.
	const xTicks = $derived(
		xScale === 'log'
			? xs.filter((x) => {
					const m = Math.log10(x);
					return Math.abs(m - Math.round(m)) < 0.001;
				})
			: [0, 0.25, 0.5, 0.75, 1].map((t) => toX(t)),
	);
	const yTicks = $derived(
		yScale === 'log'
			? Array.from({ length: Math.floor(Math.log10(Math.max(10, yMaxRaw))) + 1 }, (_, i) =>
					Math.pow(10, i),
				)
			: [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMaxRaw),
	);

	let t = $state(0);
	let playing = $state(false);
	let cancel: (() => void) | null = null;
	const x = $derived(toX(t));

	function play() {
		if (prefersReducedMotion()) {
			t = 1;
			return;
		}
		cancel?.();
		playing = true;
		cancel = animateValue(0, 1, raceMs, (v) => (t = v), () => (playing = false));
	}
	function stop() {
		cancel?.();
		cancel = null;
		playing = false;
	}
	function reset() {
		stop();
		t = 0;
	}
</script>

<div class="interactive">
	<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} against ${xLabel}`}>
		{#each yTicks as yt (yt)}
			<line x1={PADL} y1={sy(yt)} x2={W - PADR} y2={sy(yt)} stroke="var(--hairline)" stroke-width="0.6" />
			<text x={PADL - 6} y={sy(yt) + 3} text-anchor="end" class="tick">{formatY(yt)}</text>
		{/each}
		{#each xTicks as xt (xt)}
			<line x1={sx(xt)} y1={PADT} x2={sx(xt)} y2={PADT + plotH} stroke="var(--hairline)" stroke-width="0.6" />
			<text x={sx(xt)} y={H - PADB + 16} text-anchor="middle" class="tick">{formatX(xt)}</text>
		{/each}

		{#each series as s (s.label)}
			<path d={path(s.fn)} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" />
		{/each}

		<line x1={sx(x)} y1={PADT} x2={sx(x)} y2={PADT + plotH} stroke="var(--signal)" stroke-width="1.2" stroke-dasharray="3 3" />
		{#each series as s (s.label)}
			<circle cx={sx(x)} cy={sy(s.fn(x))} r="4" fill={s.color} stroke="var(--die)" stroke-width="1.5" />
		{/each}

		<text x={W - PADR} y={H - 4} text-anchor="end" class="axis">{xLabel}</text>
		<text x={10} y={12} class="axis">{yLabel}</text>
	</svg>

	<label class="slider">
		<span class="eyebrow">{xLabel}</span>
		<input type="range" min="0" max="1" step="0.001" bind:value={t} oninput={stop} />
		<span class="val tabular">{formatX(x)}</span>
	</label>

	<div class="readout-row">
		{#each series as s (s.label)}
			<span><i style={`background: ${s.color}`}></i>{s.label}: <b class="tabular">{formatY(s.fn(x))}</b></span>
		{/each}
	</div>

	{#if race}
		<div class="controls">
			<button type="button" onclick={playing ? stop : play}>{playing ? 'Pause' : 'Race'}</button>
			<button type="button" onclick={reset}>Reset</button>
		</div>
	{/if}
</div>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.tick,
	.axis {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.slider {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin-top: 0.6rem;
	}
	.slider input {
		flex: 1;
	}
	.slider .val {
		min-width: 5rem;
		text-align: right;
		font-size: 0.82rem;
	}
	.readout-row span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.readout-row i {
		width: 0.7rem;
		height: 3px;
		border-radius: 2px;
		display: inline-block;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		margin-top: 0.7rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
</style>
