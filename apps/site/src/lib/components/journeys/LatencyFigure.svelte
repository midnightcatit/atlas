<script lang="ts">
	import { BarChart } from 'layerchart';
	import { formatDuration, type Journey } from '@m2m/curriculum';

	/**
	 * Where the time goes, as a layerchart bar chart. The values span from a fifth
	 * of a microsecond to a hundred and fifty milliseconds, so they are plotted as
	 * log10 of microseconds, with the step table below carrying the actors and the
	 * real durations.
	 */
	let { journey }: { journey: Journey } = $props();

	const data = $derived(
		journey.steps.map((s, i) => ({
			step: `${i + 1}`,
			v: Number(Math.log10(s.us).toFixed(2)),
		})),
	);
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Where the time goes</p>
		<h3>{journey.title}</h3>
		<p class="lede">Illustrative latency per step, as log10 microseconds, so the whole range fits.</p>
	</div>

	<BarChart
		data={data}
		x="step"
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
		padding={{ top: 10, right: 16, bottom: 24, left: 36 }}
		height={200}
	/>

	<table class="steps">
		<tbody>
			{#each journey.steps as s, i (i)}
				<tr>
					<td class="n tabular">{i + 1}</td>
					<td class="actor">{s.actor}</td>
					<td class="dur tabular">{formatDuration(s.us)}</td>
				</tr>
			{/each}
		</tbody>
	</table>

	<figcaption>The longest bar is where to look first.</figcaption>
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
		font-size: 1rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.steps {
		width: 100%;
		border-collapse: collapse;
		margin-top: 0.7rem;
		font-size: 0.8rem;
	}
	.steps td {
		padding: 0.25rem 0.4rem;
		border-bottom: 1px solid var(--hairline);
	}
	.steps .n {
		color: var(--steel);
		width: 1.5rem;
	}
	.steps .dur {
		text-align: right;
		color: var(--ink);
		width: 5rem;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
