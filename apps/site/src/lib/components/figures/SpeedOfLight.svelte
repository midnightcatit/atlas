<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { browser } from '$app/environment';
	import { prefersReducedMotion } from '$lib/components/interactive/motion';

	/**
	 * The speed of light inside a computer. A clock cycle is a length: in one cycle
	 * a signal travels only so far. Raise the clock and the per-cycle distance
	 * shrinks, which is why dies are small and why colocation exists. Light travels
	 * about 30 cm in a nanosecond in vacuum, less in fibre.
	 */
	const C_CM_PER_NS = 30;
	const WIRE_CM = 40;
	const PX_PER_CM = 12;

	let freq = $state(3); // GHz
	const cycleNs = $derived(1 / freq);
	const cmPerCycle = $derived(C_CM_PER_NS * cycleNs);
	const cycles = $derived(WIRE_CM / cmPerCycle);

	let pos = $state(0);
	let raf = 0;
	let start = 0;

	onMount(() => {
		if (prefersReducedMotion()) {
			pos = WIRE_CM * 0.5;
			return;
		}
		const tick = (ts: number) => {
			if (!start) start = ts;
			pos = (((ts - start) / 3000) % 1) * WIRE_CM;
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
	});
	onDestroy(() => {
		if (browser && raf) cancelAnimationFrame(raf);
	});

	const x = (cm: number) => 20 + cm * PX_PER_CM;
	const width = 20 * 2 + WIRE_CM * PX_PER_CM;
	const tickMarks = $derived(
		Array.from({ length: Math.floor(cycles) + 1 }, (_, i) => i * cmPerCycle),
	);
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>The speed of light inside a computer</h3>
		<p class="lede">
			At {freq.toFixed(1)} GHz one cycle is {cycleNs.toFixed(2)} ns, and in that time a signal travels
			about {cmPerCycle.toFixed(1)} cm. Raise the clock and the per-cycle distance shrinks.
		</p>
	</div>

	<svg viewBox={`0 0 ${width} 90`} role="img" aria-label="A signal crossing a wire, one cycle per tick">
		<line x1={x(0)} y1="45" x2={x(WIRE_CM)} y2="45" stroke="var(--hairline-strong)" stroke-width="2" />
		{#each tickMarks as cm (cm)}
			<line x1={x(cm)} y1="30" x2={x(cm)} y2="60" stroke="var(--clock)" stroke-width="1" stroke-dasharray="2 3" />
		{/each}
		<circle cx={x(pos)} cy="45" r="6" fill="var(--signal)" />
	</svg>

	<label class="slider">
		<span class="eyebrow">clock</span>
		<input type="range" min="0.5" max="6" step="0.1" bind:value={freq} />
		<span class="val tabular">{freq.toFixed(1)} GHz</span>
	</label>

	<div class="readout-row">
		<span>Cycle: <b class="tabular">{cycleNs.toFixed(3)} ns</b></span>
		<span>Distance per cycle: <b class="tabular">{cmPerCycle.toFixed(2)} cm</b></span>
		<span>Cycles across a 40 cm wire: <b class="tabular">{cycles.toFixed(1)}</b></span>
	</div>

	<figcaption>
		A 3 GHz core cannot reach across 40 cm in one cycle. That is why a die is millimetres wide, why
		the L1 cache sits beside the core, and why a trading firm colocates its servers.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.6rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 36rem;
	}
	.slider {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin-top: 0.5rem;
		max-width: 36rem;
	}
	.slider input {
		flex: 1;
	}
	.slider .val {
		min-width: 4.5rem;
		text-align: right;
		font-size: 0.82rem;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
		max-width: 42rem;
	}
</style>
