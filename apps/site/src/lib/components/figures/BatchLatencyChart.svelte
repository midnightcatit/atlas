<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The batching trade on an accelerator. A fixed launch cost is paid once per
	 * batch, so latency rises with the batch size while throughput rises and then
	 * flattens as the launch is amortised across more work. The numbers are an
	 * illustrative model: a launch of a few microseconds and a small per-item cost.
	 */
	const LAUNCH_US = 5;
	const PER_ITEM_US = 0.05;

	const sizes = [1, 2, 4, 8, 16, 32, 64];
	const points = sizes.map((b) => ({
		batch: b,
		latency: Number((LAUNCH_US + b * PER_ITEM_US).toFixed(2)),
	}));

	const rows = sizes.map((b) => {
		const latency = LAUNCH_US + b * PER_ITEM_US;
		return {
			batch: b,
			latency: latency.toFixed(2),
			throughput: (b / latency).toFixed(2),
		};
	});
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>A fixed launch cost spread over a batch</h3>
		<p class="lede">End-to-end latency per batch as the batch grows, in microseconds. Illustrative model.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="batch"
			series={[{ key: 'latency', label: 'latency per batch', color: 'var(--chart-3)' }]}
			xDomain={[1, 64]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={210}
		/>
	</div>
	<div class="legend"><span><i style="background: var(--chart-3)"></i>latency per batch (µs)</span></div>
	<p class="axis-note tabular">x: batch size &nbsp; y: latency per batch (µs)</p>

	<table>
		<caption class="eyebrow">The same model, both numbers at once</caption>
		<thead>
			<tr><th>batch</th><th>latency (µs)</th><th>throughput (items/µs)</th></tr>
		</thead>
		<tbody>
			{#each rows as r (r.batch)}
				<tr><td>{r.batch}</td><td>{r.latency}</td><td>{r.throughput}</td></tr>
			{/each}
		</tbody>
	</table>

	<figcaption>
		Latency climbs with the batch because the whole batch waits for the batch to fill and the launch to finish. Throughput climbs faster and flattens, because the launch is divided across more items. A latency system keeps the batch small; a throughput system makes it large.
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
		max-width: 42rem;
	}
	.plot {
		margin-top: 0.6rem;
	}
	.legend {
		display: flex;
		gap: 1.2rem;
		margin-top: 0.5rem;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.legend i {
		width: 0.8rem;
		height: 3px;
		border-radius: 2px;
	}
	.axis-note {
		margin: 0.4rem 0 0;
		font-size: 0.7rem;
		color: var(--steel);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 1rem;
		font-size: 0.83rem;
	}
	caption {
		text-align: left;
		margin-bottom: 0.4rem;
	}
	th,
	td {
		text-align: left;
		padding: 0.35rem 0.6rem;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--font-data);
		font-variant-numeric: tabular-nums;
	}
	th {
		color: var(--steel);
		font-weight: 500;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
