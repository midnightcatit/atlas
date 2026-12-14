<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Monthly cost against request rate for the three shapes. The virtual machine is
	 * a flat line: you pay for it whether or not it is busy. The function is a line
	 * through the origin: nothing idle, more per request. The container sits between,
	 * with a smaller idle floor. The crossings are the whole lesson, and the numbers
	 * are illustrative, chosen to show the shape, not a quote.
	 */
	const series = [
		{ label: 'serverless', color: 'var(--chart-4)', fn: (rps: number) => 0.3 * rps },
		{ label: 'container', color: 'var(--chart-2)', fn: (rps: number) => 20 + 0.1 * rps },
		{ label: 'virtual machine', color: 'var(--chart-1)', fn: (rps: number) => 35 },
	];
	const money = (v: number) => {
		if (v >= 100) return `$${v.toFixed(0)}`;
		if (v >= 1) return `$${v.toFixed(1)}`;
		return `$${v.toFixed(2)}`;
	};
	const rps = (x: number) => (x >= 10 ? `${x.toFixed(0)}` : x.toFixed(1));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Idle cost against per-request cost</h3>
		<p class="lede">
			Illustrative monthly cost against request rate, log scale. Drag the rate, or press Race. The
			crossings are where the cheapest shape changes.
		</p>
	</div>
	<SliderCurve
		xMin={0.1}
		xMax={1000}
		xScale="log"
		yScale="log"
		xLabel="requests per second"
		yLabel="monthly cost"
		{series}
		formatX={rps}
		formatY={money}
		race
	/>
	<figcaption>
		Below about a hundred requests a second the function is cheapest, because it has no idle floor.
		Past that the flat virtual machine wins, because its cost does not grow with traffic while the
		others do. The container sits between. Nothing here is a quote: the point is that the idle term
		and the per-request term pull in opposite directions, and the traffic pattern decides which one
		dominates.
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
