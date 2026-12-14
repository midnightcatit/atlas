<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Throughput of a locked bounded queue against the ring buffer, from the LMAX
	 * Disruptor paper (Nehalem 2.8 GHz, Windows, 1 producer and 1 consumer, 500
	 * million messages). The values are the paper's measured results, labelled
	 * with their source rather than presented as a property of any machine.
	 */
	const rows = [
		{ name: 'locked queue', mops: 5.34 },
		{ name: 'ring buffer', mops: 26.0 },
	];

	// Latency per hop, in nanoseconds, from the same paper.
	const latency = [
		{ stat: 'min', abq: '145', ring: '29' },
		{ stat: 'mean', abq: '32,757', ring: '52' },
		{ stat: '99% under', abq: '2,097,152', ring: '128' },
		{ stat: '99.99% under', abq: '4,194,304', ring: '8,192' },
		{ stat: 'max', abq: '5,069,086', ring: '175,567' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Roughly five times the throughput, three orders less latency</h3>
		<p class="lede">
			Operations per second, one producer and one consumer. Measured in the LMAX Disruptor paper, 2011.
		</p>
	</div>

	<BarChart
		data={rows}
		x="name"
		y="mops"
		series={[{ key: 'mops', label: 'million ops/s', color: 'var(--chart-1)' }]}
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
		height={460}
	/>
	<p class="axis-note tabular">y: million operations per second (1P, 1C)</p>

	<table>
		<caption class="eyebrow">Latency per hop, nanoseconds, same paper</caption>
		<thead>
			<tr><th>statistic</th><th>locked queue</th><th>ring buffer</th></tr>
		</thead>
		<tbody>
			{#each latency as r (r.stat)}
				<tr><td>{r.stat}</td><td>{r.abq}</td><td>{r.ring}</td></tr>
			{/each}
		</tbody>
	</table>

	<figcaption>
		The headline is the mean, but the tail is the story: a locked queue spikes to milliseconds at the 99th percentile while the ring stays in the hundreds of nanoseconds. These are the paper's numbers from 2011 on one machine, not a promise about yours.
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
		max-width: 44rem;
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
