<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * The storage estimate, the third step of the method. Storage grows linearly
	 * with the write rate and the horizon, so the only question is which power of
	 * ten the write rate sits at. Drag the years and watch where each rate lands.
	 */
	const BYTES_PER_ROW = 500;
	const TB = 1e12;
	const series = [
		{ label: '10M new links/day', color: 'var(--chart-4)', fn: (y: number) => (10e6 * 365 * BYTES_PER_ROW * y) / TB },
		{ label: '50M new links/day', color: 'var(--chart-2)', fn: (y: number) => (50e6 * 365 * BYTES_PER_ROW * y) / TB },
		{ label: '100M new links/day', color: 'var(--chart-5)', fn: (y: number) => (100e6 * 365 * BYTES_PER_ROW * y) / TB },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>What ten years of writes costs</h3>
		<p class="lede">
			Storage for three write rates, at 500 bytes a row, on log scale. Drag the horizon, or press Race.
		</p>
	</div>
	<SliderCurve
		xMin={1}
		xMax={10}
		yScale="log"
		xLabel="years"
		yLabel="storage (TB)"
		{series}
		formatX={(y) => `${y.toFixed(0)} yr`}
		formatY={(t) => `${t < 10 ? t.toFixed(1) : t.toFixed(0)} TB`}
		race
	/>
	<figcaption>
		At 100 million new links a day and 500 bytes each, ten years is about 180 terabytes, which is one
		replicated key-value store and not a data lake. At ten million a day it is about 18 terabytes.
		The estimate is not exact and does not need to be: it tells you the order of magnitude, which is
		what decides the design. The row size and the rates are illustrative.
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
