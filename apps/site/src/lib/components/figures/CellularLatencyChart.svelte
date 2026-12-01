<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * A latency budget for one round trip on a cellular link, roughly split by where
	 * the time goes, for LTE and for 5G NR. The numbers are illustrative of the shape,
	 * not a measurement of a particular network: the point is that the air interface
	 * scheduling and the core are the big terms, and the propagation over a few
	 * kilometres is small.
	 */
	const rows = [
		{ layer: 'propagation', lte: 0.05, nr: 0.05 },
		{ layer: 'device', lte: 0.5, nr: 0.3 },
		{ layer: 'scheduling', lte: 1.0, nr: 0.25 },
		{ layer: 'radio', lte: 3.0, nr: 1.5 },
		{ layer: 'transport', lte: 2.0, nr: 1.0 },
		{ layer: 'core', lte: 2.0, nr: 1.0 },
	];
	const data = rows.map((r) => ({ ...r }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Where a cellular round trip goes</h3>
		<p class="lede">
			An illustrative latency budget in milliseconds for LTE and 5G NR. The shape is the lesson,
			not the exact values.
		</p>
	</div>

	<BarChart
		data={data}
		x="layer"
		series={[
			{ key: 'lte', label: 'LTE', color: 'var(--chart-6)' },
			{ key: 'nr', label: '5G NR', color: 'var(--chart-2)' },
		]}
		axis={true}
		grid={true}
		legend={true}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 36 }}
		height={240}
	/>

	<p class="axis-note tabular">y: milliseconds of a round trip</p>
	<figcaption>
		Propagation over a couple of kilometres is microseconds, a rounding error next to the
		scheduling and the core. So bandwidth and latency are separate problems: a wide channel does
		not shorten the wait for a scheduling grant, and lowering the latency means changing the frame
		structure and the core, which is what 5G NR does. The air interface is a scheduled, shared
		resource even so, and that scheduling is most of the round trip.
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
