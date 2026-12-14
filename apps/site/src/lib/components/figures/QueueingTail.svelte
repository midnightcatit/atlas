<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * The utilization against latency trade. The expected wait in a simple queue,
	 * in units of the service time, as the server gets busier. The point is the
	 * shape: below half load the wait barely moves, and as utilization nears one it
	 * rises faster than the load, so the last few percent of headroom are the most
	 * expensive to give up.
	 */
	const series = [
		{ label: 'expected wait', color: 'var(--chart-5)', fn: (u: number) => u / (1 - u) },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Pushing throughput costs latency</h3>
		<p class="lede">
			Drag the utilization, the fraction of capacity used, and watch the expected wait. It is in
			multiples of one request's service time.
		</p>
	</div>
	<SliderCurve
		xMin={0.02}
		xMax={0.98}
		xLabel="utilization"
		yLabel="wait (x service time)"
		{series}
		formatX={(u) => `${(u * 100).toFixed(0)}%`}
		formatY={(w) => `${w.toFixed(1)}x`}
		race
	/>
	<figcaption>
		At 50 percent utilization the expected wait is one service time. At 90 percent it is nine
		times that, and at 99 percent it is ninety-nine times. Utilization and latency are not
		independent, so a service run at the edge of its capacity has a tail that grows without
		bound. The fix is slack, or refusing the load early rather than letting every request get
		slower. The curve is the simple single-server model, enough to show the shape.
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
