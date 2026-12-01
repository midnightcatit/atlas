<script lang="ts">
	import { allModules, tracks } from '@m2m/curriculum';
	import { BarChart } from 'layerchart';

	/**
	 * Coverage across the spine, as a layerchart bar chart: built modules per track.
	 * Generated from the spine, so the chart and the map can never disagree.
	 */
	const data = tracks.map((t) => ({
		name: t.title,
		built: t.modules.filter((m) => m.status === 'built').length,
		total: t.modules.length,
	}));
	const built = allModules.filter((m) => m.status === 'built').length;
	const total = allModules.length;
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Chart</p>
		<h3>Coverage across the spine</h3>
		<p class="lede">
			{built} of {total} modules built, by track. Depth first: the low tracks fill before the high
			ones.
		</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="built"
		series={[{ key: 'built', label: 'modules built', color: 'var(--chart-4)' }]}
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
		height={190}
	/>

	<figcaption>
		Every bar is generated from the curriculum spine, so the chart and the map can never disagree.
		As modules land, the bars fill in place.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 0 0 2rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.6rem;
		font-size: 0.86rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
