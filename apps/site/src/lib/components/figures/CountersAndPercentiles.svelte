<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Counters and percentiles. A counter gives a total; a percentile gives the
	 * shape of the distribution above the average. The p99 is the slow end a mean
	 * hides, and it is the number a client actually feels. Values are an
	 * illustrative model of a request latency, in milliseconds.
	 */
	const rows = [
		{ p: 'p50', ms: 8, share: 'half the requests are faster' },
		{ p: 'p90', ms: 15, share: 'nine in ten are faster' },
		{ p: 'p99', ms: 60, share: 'the tail most clients notice' },
		{ p: 'p99.9', ms: 180, share: 'the worst one in a thousand' },
	];
	const data = rows.map((r) => ({ p: r.p, ms: r.ms }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>One distribution, read by its percentiles</h3>
		<p class="lede">Request latency in milliseconds at four percentiles. Illustrative model.</p>
	</div>
	<div class="plot">
		<BarChart
			{data}
			x="p"
			y="ms"
			series={[{ key: 'ms', label: 'latency', color: 'var(--chart-3)' }]}
			axis={true}
			grid={true}
			legend={false}
			props={{
				xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
				yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
				grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
				bars: { radius: 3 },
			}}
			padding={{ top: 10, right: 16, bottom: 24, left: 40 }}
			height={300}
		/>
	</div>
	<table>
		<caption class="eyebrow">The same numbers, and what each one means</caption>
		<thead>
			<tr><th>percentile</th><th>latency (ms)</th><th>what it says</th></tr>
		</thead>
		<tbody>
			{#each rows as r (r.p)}
				<tr><td>{r.p}</td><td>{r.ms}</td><td>{r.share}</td></tr>
			{/each}
		</tbody>
	</table>
	<figcaption>
		The average sits near the p50 and hides the tail. The p99 is sixty times the p50, and it is the number the slowest one percent of clients hit every time. A counter tells you how many requests ran; the percentiles tell you how they went, and the shape is where the tuning lives.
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
	.plot {
		margin-top: 0.6rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 1rem;
		font-size: 0.83rem;
	}
	caption {
		text-align: left;
		margin-bottom: 0.4rem;
	}
	th,
	td {
		text-align: left;
		padding: 0.35rem 0.6rem;
		border-bottom: 1px solid var(--hairline);
	}
	th {
		color: var(--steel);
		font-weight: 500;
	}
	td:nth-child(2) {
		font-family: var(--font-data);
		font-variant-numeric: tabular-nums;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
