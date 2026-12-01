<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Non-overlapping 20 MHz channels in each WiFi band. The 2.4 GHz band fits only
	 * three channels that do not overlap, which is the root of most home wireless
	 * trouble. The 5 GHz and 6 GHz bands have many more. The counts are approximate
	 * and depend on the country and the regulator.
	 */
	const data = [
		{ name: '2.4 GHz', n: 3, color: 'var(--chart-7)' },
		{ name: '5 GHz', n: 25, color: 'var(--chart-2)' },
		{ name: '6 GHz', n: 59, color: 'var(--chart-4)' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Three channels, or fifty-nine</h3>
		<p class="lede">
			Non-overlapping 20 MHz channels per band. Approximate and regulatory dependent, not a fixed
			worldwide count.
		</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="n"
		series={[{ key: 'n', label: 'channels', color: 'var(--chart-1)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 34, left: 36 }}
		height={210}
	/>

	<figcaption>
		Only a handful of 2.4 GHz channels do not overlap, so neighbours on different channels still
		interfere at the edges, and everyone competing for three lanes is why a crowded apartment
		slows to a crawl. The 5 GHz and 6 GHz bands are the fix, at the price of shorter range, because
		higher frequencies do not pass through walls as well.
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
