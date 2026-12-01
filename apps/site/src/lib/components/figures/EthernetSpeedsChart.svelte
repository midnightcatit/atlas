<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Ethernet link rates over the decades, as a bar chart of log10 megabits per
	 * second. The values are the wire rates of the named standards, not what any
	 * application sees. The shape is the story of the medium: each generation is
	 * roughly an order of magnitude above the last, bought with better cable, better
	 * coding, and more pairs or more lanes rather than with more power.
	 */
	const rows = [
		{ name: '10M', rate: 10 },
		{ name: '100M', rate: 100 },
		{ name: '1G', rate: 1_000 },
		{ name: '10G', rate: 10_000 },
		{ name: '40G', rate: 40_000 },
		{ name: '100G', rate: 100_000 },
		{ name: '400G', rate: 400_000 },
	];
	const data = rows.map((r) => ({ name: r.name, v: Number(Math.log10(r.rate).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>An order of magnitude a generation</h3>
		<p class="lede">
			Ethernet wire rates, log10 megabits per second. Nominal standard rates, not measured
			throughput.
		</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 Mbit/s', color: 'var(--chart-5)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 34, left: 40 }}
		height={220}
	/>

	<p class="axis-note tabular">y: log10 Mbit/s, so each step of one is ten times the rate</p>
	<figcaption>
		The cable did not get faster; the signalling did. 10BASE-T used one pair each way with a simple
		line code. 1000BASE-T uses all four pairs at once with five voltage levels per pair. 10G over
		copper needs far more, which is why the cheap copper option tops out before fibre does.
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
