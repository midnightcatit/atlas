<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The width of a vector instruction, as a layerchart bar chart: how many 32-bit
	 * operations one instruction can issue. The lanes are the theoretical width of
	 * each instruction set, and the real speedup is usually lower, bounded by memory
	 * bandwidth and the number of execution ports. The chart shows the ceiling, not a
	 * promise.
	 */
	const widths = [
		{ name: 'scalar', lanes: 1 },
		{ name: 'SSE', lanes: 4 },
		{ name: 'AVX2', lanes: 8 },
		{ name: 'AVX-512', lanes: 16 },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Wider, not faster</h3>
		<p class="lede">32-bit operations per instruction, by instruction set. The real gain is bounded by memory and ports.</p>
	</div>

	<BarChart
		data={widths}
		x="name"
		y="lanes"
		series={[{ key: 'lanes', label: 'lanes', color: 'var(--chart-4)' }]}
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
		A vector instruction does several operations, so the work per instruction rises with the width. That is only a speedup when the data is already in registers or cache: a wider instruction reading from memory is still waiting on memory. Vectorize the arithmetic, after the layout is right, not before.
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
