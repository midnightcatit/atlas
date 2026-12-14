<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * How one label turns into a metrics outage and a metrics bill. Time series are the
	 * product of the value counts of the labels, so adding a per-user label multiplies
	 * the series count by the user count. Plotted as log10 series, since the range is
	 * six orders of magnitude. Illustrative counts.
	 */
	const rows = [
		{ label: 'endpoint', series: 20 },
		{ label: '+ status', series: 100 },
		{ label: '+ region', series: 1_000 },
		{ label: '+ user id', series: 20_000_000 },
	];
	const data = rows.map((r) => ({ label: r.label, log10: Number(Math.log10(r.series).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Cardinality is a multiplier</h3>
		<p class="lede">
			The number of time series is the product of the value counts of the labels. Adding one
			high-cardinality label multiplies it. Log10 series, illustrative counts.
		</p>
	</div>
	<BarChart
		data={data}
		x="label"
		y="log10"
		series={[{ key: 'log10', label: 'log10 time series', color: 'var(--copper)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 40 }}
		height={220}
	/>
	<p class="axis-note tabular">y: log10 time series. endpoint 20, +status 100, +region 1000, +user id 20,000,000</p>

	<figcaption>
		An endpoint label is twenty series, which is nothing. Adding a user id makes it twenty million,
		which is a different system and a different bill. The rule is blunt: never put an unbounded
		value, a user, a request id, a path with ids in it, into a metric label. That data belongs in a
		log or a trace, where a high-cardinality value costs a little to store and nothing to index.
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
		max-width: 40rem;
	}
	.axis-note {
		margin: 0.4rem 0 0;
		font-size: 0.7rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
