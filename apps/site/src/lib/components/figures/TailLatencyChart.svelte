<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Two versions of the same request path, read at four percentiles. The tuned
	 * version halves the typical request, but it stalls the rare one, so the tail
	 * gets worse while the average gets better. The numbers are an illustrative
	 * model of a latency distribution, not a measurement of any machine.
	 */
	const rows = [
		{ p: 'p50', before: 10, after: 6 },
		{ p: 'p90', before: 30, after: 26 },
		{ p: 'p99', before: 120, after: 150 },
		{ p: 'p99.9', before: 600, after: 1400 },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Better on average, worse where it counts</h3>
		<p class="lede">
			Request latency in milliseconds at four percentiles, before and after a change. Illustrative
			model.
		</p>
	</div>

	<BarChart
		data={rows}
		x="p"
		series={[
			{ key: 'before', label: 'before', color: 'var(--chart-2)' },
			{ key: 'after', label: 'after', color: 'var(--copper)' },
		]}
		axis={true}
		grid={true}
		legend={true}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 46 }}
		height={320}
	/>
	<p class="axis-note tabular">
		x: percentile &nbsp; y: latency (ms) &nbsp; the mean sits near the p50 and shows none of this
	</p>

	<figcaption>
		The change helped the median and the p90, which is the part an average reports, and it made the
		p99.9 more than twice as bad. A user does not feel the median; they feel the one request in a
		thousand that stalls, and on the day it stalls they notice. A change that improves the middle and
		worsens the tail is a regression, so the comparison has to be made at the tail, not at the mean.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.axis-note {
		margin: 0.4rem 0 0;
		font-size: 0.7rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
