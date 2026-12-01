<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Allowed downtime per year for a range of availability targets, log10 minutes on
	 * the y axis so the small numbers stay visible. These are arithmetic, not a
	 * measurement: one percent of a year, a tenth of a percent, and so on. The point
	 * is that each nine is a factor of ten less room, and the last ones are minutes.
	 */
	const year_minutes = 365 * 24 * 60;
	const rows = [
		{ slo: '99%', down: year_minutes * 0.01 },
		{ slo: '99.9%', down: year_minutes * 0.001 },
		{ slo: '99.95%', down: year_minutes * 0.0005 },
		{ slo: '99.99%', down: year_minutes * 0.0001 },
		{ slo: '99.999%', down: year_minutes * 0.00001 },
	];
	const data = rows.map((r) => ({ slo: r.slo, log10min: Number(Math.log10(r.down).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Each nine is a tenth of the budget</h3>
		<p class="lede">
			Allowed downtime per year, as log10 minutes, for each availability target. Arithmetic, not a
			benchmark.
		</p>
	</div>

	<BarChart
		data={data}
		x="slo"
		y="log10min"
		series={[{ key: 'log10min', label: 'log10 allowed downtime minutes / year', color: 'var(--copper)' }]}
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
	<p class="axis-note tabular">y: log10 minutes per year &nbsp; 99% is about 3.7 days, 99.99% about 53 minutes</p>

	<figcaption>
		An availability target is an error budget in disguise: 99.9% over a year allows about eight hours
		and forty-six minutes of failure, and 99.99% allows about fifty-three minutes. The budget is what
		makes the trade concrete. You may spend it on a risky deploy and learn from the failure, and when
		it is gone you stop changing things and fix the reliability. A team with no budget has no way to
		say yes to a deploy that might cost a few minutes.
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
