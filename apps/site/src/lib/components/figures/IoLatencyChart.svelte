<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The latency ladder, as a layerchart bar chart. The values span nine orders of
	 * magnitude, so they are plotted as log10 of nanoseconds, which is the only way
	 * a single chart can hold an L1 hit and a round trip across an ocean. Numbers
	 * are typical, illustrative, not a datasheet.
	 */
	const levels = [
		{ name: 'L1', ns: 1, label: '1 ns' },
		{ name: 'DRAM', ns: 100, label: '100 ns' },
		{ name: 'SSD', ns: 100_000, label: '100 µs' },
		{ name: 'DC RTT', ns: 500_000, label: '500 µs' },
		{ name: 'HDD', ns: 10_000_000, label: '10 ms' },
		{ name: 'WAN', ns: 150_000_000, label: '150 ms' },
	];
	const data = levels.map((l) => ({ name: l.name, v: Number(Math.log10(l.ns).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Nine orders of magnitude, one picture</h3>
		<p class="lede">
			Latency by level, as log10 nanoseconds. L1 to a round trip across an ocean, on one axis.
		</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 ns', color: 'var(--chart-5)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 24, left: 36 }}
		height={340}
	/>

	<figcaption>
		The chart is the lesson in one picture: people optimize the fast end, where there is nothing
		left to win, and ignore the slow end, where one avoided trip is worth a million instructions.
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
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
