<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * The crossover between paying per request and paying for a server. Serverless is
	 * free when idle and expensive when busy; a provisioned server is a flat cost
	 * whether it works or not. Somewhere the two cross. Drag the load past the crossing
	 * and see which shape wins. Illustrative rates.
	 */
	const series = [
		{ label: 'serverless, $0.20 per million', color: 'var(--signal)', fn: (r: number) => (r / 1e6) * 0.2 },
		{ label: 'provisioned, $50 per day', color: 'var(--copper)', fn: () => 50 },
	];
	const fmtX = (x: number) => {
		if (x >= 1e9) return `${(x / 1e9).toFixed(1)}B`;
		if (x >= 1e6) return `${(x / 1e6).toFixed(0)}M`;
		if (x >= 1e3) return `${(x / 1e3).toFixed(0)}k`;
		return String(Math.round(x));
	};
	const money = (v: number) => `$${v >= 100 ? Math.round(v) : v.toFixed(2)}`;
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Where serverless and a server cross</h3>
		<p class="lede">
			Daily cost against requests per day, log scale. Serverless charges nothing at zero and rises
			with load; a provisioned server is a flat line. The crossing is the load above which the
			server is cheaper.
		</p>
	</div>
	<SliderCurve
		xMin={1000}
		xMax={1000000000}
		xScale="log"
		xLabel="requests per day"
		yLabel="cost per day"
		{series}
		formatX={fmtX}
		formatY={money}
	/>
	<figcaption>
		Below the crossing, serverless wins because the idle server would be waste. Above it, the
		provisioned server wins because it is busy enough to pay for itself. The crossover moves with
		the request cost, the server price, and how bursty the load is, which is why "which is cheaper"
		has no answer without the numbers.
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
