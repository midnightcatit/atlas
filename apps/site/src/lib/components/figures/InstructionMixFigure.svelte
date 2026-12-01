<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The instruction mix, as a layerchart bar chart. Kept deliberately simple: one
	 * series, a real axis and grid, in the site palette, so the numbers and the
	 * flows share one charting stack. Numbers are indicative of common integer
	 * workloads, not a benchmark.
	 */
	const mix = [
		{ name: 'ALU', pct: 40 },
		{ name: 'Load', pct: 26 },
		{ name: 'Branch', pct: 18 },
		{ name: 'Store', pct: 10 },
		{ name: 'Other', pct: 6 },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>What a program is actually made of</h3>
		<p class="lede">Rough share of dynamic instructions in a typical integer workload.</p>
	</div>

	<BarChart
		data={mix}
		x="name"
		y="pct"
		series={[{ key: 'pct', label: 'share', color: 'var(--chart-2)' }]}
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
		height={210}
	/>

	<figcaption>
		Loads and branches together are nearly half of what runs. That is why the two facts worth knowing
		about a CPU are how long a load takes to arrive and what happens on a branch, and why the ISA that
		makes those cheap is the one that wins.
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
