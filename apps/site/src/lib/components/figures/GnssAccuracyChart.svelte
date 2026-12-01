<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Typical positioning accuracy by technique, as a bar chart of log10 metres. The
	 * values are illustrative of the order of magnitude each technique reaches, not a
	 * guarantee for any particular receiver or sky view. The shape is the ladder: the
	 * satellite alone gives metres, and each correction step buys another factor of ten.
	 */
	const rows = [
		{ name: 'autonomous', m: 3 },
		{ name: 'SBAS', m: 1 },
		{ name: 'DGPS', m: 0.5 },
		{ name: 'PPP', m: 0.1 },
		{ name: 'RTK', m: 0.02 },
	];
	const data = rows.map((r) => ({ name: r.name, v: Number(Math.log10(r.m).toFixed(2)), m: r.m }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Each correction buys a factor of ten</h3>
		<p class="lede">
			Typical positioning accuracy by technique, log10 metres. Illustrative of the order of
			magnitude, not a guarantee for a given receiver.
		</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 m', color: 'var(--chart-4)' }]}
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

	<p class="axis-note tabular">y: log10 metres, so each step of one is ten times better</p>
	<figcaption>
		The autonomous fix is what a phone gives without help, and it is metres because the atmosphere
		and the geometry are metres. Every step up the ladder needs infrastructure, a nearby base
		station or a precise orbit network, and each buys about a factor of ten. The satellite is the
		same at every step; the difference is how much of its error is corrected for.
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
