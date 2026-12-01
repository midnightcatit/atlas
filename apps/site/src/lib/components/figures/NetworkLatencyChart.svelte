<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Round-trip latency by distance, as a layerchart bar chart. The values span five
	 * orders of magnitude, so they are plotted as log10 of microseconds. They are
	 * typical and rounded, not a measurement of any one link: what matters is the
	 * shape, that the floor is set by distance and not by code for anything past a
	 * rack.
	 */
	const paths = [
		{ name: 'loopback', us: 20 },
		{ name: 'same rack', us: 50 },
		{ name: 'same DC', us: 150 },
		{ name: 'same metro', us: 1_000 },
		{ name: 'cross-country', us: 30_000 },
		{ name: 'cross-ocean', us: 110_000 },
	];
	const data = paths.map((p) => ({ name: p.name, v: Number(Math.log10(p.us).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The floor is the distance, not the code</h3>
		<p class="lede">Typical round-trip latency by path, log10 microseconds. Illustrative, not a datasheet.</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 µs', color: 'var(--chart-2)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 36 }}
		height={230}
	/>

	<figcaption>
		Inside a rack the kernel and the NIC dominate, and shaving microseconds is worth it. Past a metro the speed of light dominates, and no code change matters. Knowing which segment a message is on decides whether the work is in the stack or in the geography.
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
