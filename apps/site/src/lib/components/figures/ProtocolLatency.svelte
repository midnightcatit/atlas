<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The latency budget of a colocated round trip, stage by stage, in nanoseconds.
	 * The numbers are typical and illustrative, not a measurement of any venue, but
	 * the shape is the lesson: no single stage is the whole cost, and the round trip
	 * is the sum, so the wins come from the slowest terms.
	 */
	const stages = [
		{ name: 'app to NIC', ns: 900 },
		{ name: 'wire to gateway', ns: 2000 },
		{ name: 'gateway decode', ns: 500 },
		{ name: 'sequencer', ns: 200 },
		{ name: 'match', ns: 300 },
		{ name: 'feed encode', ns: 400 },
		{ name: 'feed to client', ns: 2000 },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The round trip is a sum of stages</h3>
		<p class="lede">
			Where the microseconds go on a colocated order path, in nanoseconds. Illustrative values.
		</p>
	</div>
	<BarChart
		data={stages}
		x="name"
		y="ns"
		series={[{ key: 'ns', label: 'nanoseconds', color: 'var(--chart-5)' }]}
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
		height={230}
	/>
	<figcaption>
		The network legs and the gateway decode dominate, and the match itself is a small slice. That is
		why colocation and a binary protocol matter more than a faster matcher: the exchange's core is
		already fast, and most of the round trip is the trip. A kernel-bypass path and a fixed-offset
		message cut the two largest bars, which is the whole game at this latency.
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
