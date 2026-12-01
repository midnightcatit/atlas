<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * A tick-to-trade budget, stage by stage, in nanoseconds. The numbers are
	 * illustrative of a co-located system, not a datasheet: the point is the shape,
	 * that the wire dominates and each software stage is a target the team measures
	 * and defends with a histogram, not an average.
	 */
	const stages = [
		{ name: 'NIC receive', ns: 250 },
		{ name: 'decode', ns: 180 },
		{ name: 'book update', ns: 220 },
		{ name: 'strategy', ns: 400 },
		{ name: 'risk check', ns: 40 },
		{ name: 'encode', ns: 120 },
		{ name: 'wire out', ns: 1200 },
	];
	const data = stages.map((s) => ({ stage: s.name, ns: s.ns }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The budget, stage by stage</h3>
		<p class="lede">Nanoseconds per stage on a co-located tick-to-trade path. Illustrative, not a datasheet.</p>
	</div>

	<BarChart
		data={data}
		x="stage"
		y="ns"
		series={[{ key: 'ns', label: 'stage latency (ns)', color: 'var(--chart-5)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 44 }}
		height={230}
	/>
	<p class="axis-note tabular">y: latency (ns) &nbsp; the wire is the exchange's, the rest is yours</p>

	<figcaption>
		The wire out dominates and is not yours to change, which is exactly why every stage before it is worth shaving. A team reduces the end-to-end number by attacking the largest stage it owns, then the next, measuring each with a tail, not a mean.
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
