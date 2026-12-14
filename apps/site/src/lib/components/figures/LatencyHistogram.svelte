<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * A latency distribution, drawn as a histogram. Most operations land in a
	 * narrow fast band on the left; a small number spill into the tail on the
	 * right. The mean sits inside the fat band and says nothing about the tail,
	 * which is the whole reason percentiles exist. The counts are an illustrative
	 * shape, not a measurement of any machine.
	 */
	const bins = [
		{ label: '0-1', count: 62 },
		{ label: '1-2', count: 21 },
		{ label: '2-4', count: 9 },
		{ label: '4-8', count: 4 },
		{ label: '8-16', count: 2.4 },
		{ label: '16-32', count: 1 },
		{ label: '32-64', count: 0.4 },
		{ label: '64-128', count: 0.2 },
	];
	const data = bins.map((b) => ({ bin: b.label, pct: b.count }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Almost everything is fast, and the tail is the point</h3>
		<p class="lede">Share of operations per latency bin, in microseconds. Illustrative distribution.</p>
	</div>

	<BarChart
		data={data}
		x="bin"
		y="pct"
		series={[{ key: 'pct', label: 'share of operations', color: 'var(--chart-5)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 30, left: 40 }}
		height={340}
	/>
	<p class="axis-note tabular">x: latency bin (µs) &nbsp; y: percent of operations</p>

	<table>
		<caption class="eyebrow">What the summary statistics say about this shape</caption>
		<thead>
			<tr><th>statistic</th><th>value</th><th>reads as</th></tr>
		</thead>
		<tbody>
			<tr><td>mean</td><td>about 1.9 µs</td><td>inside the fast band, misleading</td></tr>
			<tr><td>p50</td><td>about 0.8 µs</td><td>the common case</td></tr>
			<tr><td>p99</td><td>about 7 µs</td><td>what a client actually notices</td></tr>
			<tr><td>p99.9</td><td>about 40 µs</td><td>the spike that causes an outage</td></tr>
		</tbody>
	</table>

	<figcaption>
		The mean is a number almost nothing experienced. The percentiles walk up the tail and name the values real operations hit, which is the only honest way to describe a latency distribution.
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
		font-family: var(--font-data);
		font-variant-numeric: tabular-nums;
	}
	th {
		color: var(--steel);
		font-weight: 500;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
