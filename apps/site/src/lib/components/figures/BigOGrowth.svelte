<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * How Big O moves. Drag n, or race it, and watch the operation counts. The
	 * lesson is the crossing: below it the smaller constant wins, above it the shape
	 * wins, and every "it got slow" story is a crossing.
	 */
	const series = [
		{ label: 'O(n)', color: 'var(--chart-2)', fn: (n: number) => n },
		{ label: 'O(n log n)', color: 'var(--chart-4)', fn: (n: number) => n * Math.log2(n) },
		{ label: 'O(n²)', color: 'var(--chart-5)', fn: (n: number) => n * n },
	];
	const fmtBig = (y: number) => {
		if (y >= 1e12) return `${(y / 1e12).toFixed(1)}T`;
		if (y >= 1e9) return `${(y / 1e9).toFixed(1)}B`;
		if (y >= 1e6) return `${(y / 1e6).toFixed(1)}M`;
		if (y >= 1e3) return `${(y / 1e3).toFixed(1)}k`;
		return String(Math.round(y));
	};
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>How Big O moves</h3>
		<p class="lede">
			Drag n, or press Race, and watch the operation counts. Below a crossing the smaller constant
			wins; above it, the shape wins.
		</p>
	</div>
	<SliderCurve
		xMin={10}
		xMax={1000000}
		xScale="log"
		yScale="log"
		xLabel="n (log scale)"
		yLabel="operations"
		{series}
		formatX={fmtBig}
		formatY={fmtBig}
		race
	/>
	<figcaption>
		At n = 10,000 the linear algorithm does 10,000 steps and the quadratic one does 100,000,000. The
		curve's shape, not the constant in front of it, is what decides once n is large.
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
