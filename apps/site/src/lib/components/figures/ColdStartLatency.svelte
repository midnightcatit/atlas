<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Cold-start time by shape, log10 milliseconds. The values are typical and
	 * illustrative, not a datasheet: a machine boot is seconds, a container start is
	 * under a second, a function cold start is a few hundred milliseconds and a warm
	 * one is a fraction of a millisecond. The shape is the point, four orders of
	 * magnitude between a boot and a warm call.
	 */
	const rows = [
		{ name: 'VM boot', ms: 30_000 },
		{ name: 'container start', ms: 800 },
		{ name: 'function cold', ms: 300 },
		{ name: 'function warm', ms: 1 },
	];
	const data = rows.map((r) => ({ name: r.name, v: Number(Math.log10(r.ms).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>From a boot to a warm call</h3>
		<p class="lede">Cold-start time by shape, log10 milliseconds. Illustrative, not a datasheet.</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 ms', color: 'var(--chart-4)' }]}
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
		A virtual machine boot is seconds, a container start is under a second, a function cold start is
		a few hundred milliseconds, and a warm call is a fraction of a millisecond. The gap between cold
		and warm is the reason a provisioned pool exists: it pays the cold cost in advance so no request
		pays it. The numbers move with the runtime, the image size, and the provider, but the order of
		magnitude between a boot and a warm call does not.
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
