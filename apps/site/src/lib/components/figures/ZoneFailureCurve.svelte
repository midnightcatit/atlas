<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Expected downtime a year against the number of independent zones, for two
	 * per-zone availabilities. More zones multiply the chance that all of them are
	 * down at once, so the curve falls steeply. This is the arithmetic of
	 * redundancy, not a measurement: it assumes the zones fail independently, which
	 * a shared power feed or a shared control plane can break.
	 */
	const minutesPerYear = 365 * 24 * 60;
	const series = [
		{ label: '99.9% per zone', color: 'var(--chart-2)', fn: (n: number) => Math.pow(0.001, n) * minutesPerYear },
		{ label: '99% per zone', color: 'var(--chart-5)', fn: (n: number) => Math.pow(0.01, n) * minutesPerYear },
	];
	const fmt = (y: number) => {
		if (y >= 1) return `${y.toFixed(y < 10 ? 1 : 0)} min`;
		if (y >= 1 / 60) return `${(y * 60).toFixed(1)} s`;
		return `${(y * 3600).toFixed(0)} ms`;
	};
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Redundancy multiplies the nines</h3>
		<p class="lede">
			Expected downtime a year against the number of independent zones, log scale. Drag the zones, or
			press Race. Arithmetic, assuming the zones fail independently.
		</p>
	</div>
	<SliderCurve
		xMin={1}
		xMax={4}
		yScale="log"
		xLabel="independent zones"
		yLabel="downtime a year"
		{series}
		formatX={(x) => String(Math.round(x))}
		formatY={fmt}
		race
	/>
	<figcaption>
		One zone at 99.9% is about nine hours of downtime a year. Two independent zones cut the chance
		that both are down at once to a thousandth of that, and three cut it again. The catch is the word
		independent: if the zones share a power feed, a network path, or the provider's control plane, a
		single event can take several at once, and the curve is optimistic.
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
		margin: 0 0 0.8rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
