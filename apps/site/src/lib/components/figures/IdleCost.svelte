<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * The utilization tax. A provisioned server costs the same whether it is busy or
	 * not, so the cost of each unit of work is the price divided by how full the server
	 * is. At full utilization one unit of work costs one unit; at a quarter full it
	 * costs four. The flat line is the same server, right-sized. The gap is the idle
	 * spend. Illustrative, normalized so full utilization is one.
	 */
	const series = [
		{ label: 'as provisioned', color: 'var(--copper)', fn: (u: number) => 100 / u },
		{ label: 'right-sized to the load', color: 'var(--chart-4)', fn: () => 1 },
	];
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>The utilization tax</h3>
		<p class="lede">
			Cost of one unit of work against how full the server is. Slide the utilization down and watch
			the true cost per unit rise, even though the hourly price never changed.
		</p>
	</div>
	<SliderCurve
		xMin={5}
		xMax={100}
		xLabel="utilization (%)"
		yLabel="cost per unit of work"
		{series}
		formatX={(x) => `${Math.round(x)}%`}
		formatY={(y) => `${y.toFixed(1)}x`}
		race
	/>
	<figcaption>
		At ten percent utilization each unit of work costs ten times what it should, and nothing is on
		fire. This is why right-sizing and turning off idle environments are the first cost levers: they
		move the curve, not the price. Serverless removes the tax by charging nothing when idle, and pays
		for it with a premium per request at the busy end.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
	}
	.head h3 {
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
