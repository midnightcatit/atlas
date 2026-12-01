<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Quorum size against cluster size. A majority is floor(N/2) + 1 nodes, and the
	 * failures a cluster tolerates is N minus that quorum. The point is the shape:
	 * each extra tolerated failure costs two nodes, and an even-sized cluster gives
	 * no more tolerance than the odd size below it.
	 */
	const rows = [
		{ size: 1, quorum: 1, faults: 0 },
		{ size: 3, quorum: 2, faults: 1 },
		{ size: 4, quorum: 3, faults: 1 },
		{ size: 5, quorum: 3, faults: 2 },
		{ size: 7, quorum: 4, faults: 3 },
	];
	const data = rows.map((r) => ({ ...r, size: `${r.size}` }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>What a majority tolerates</h3>
		<p class="lede">
			Nodes needed to form a quorum, and failures tolerated, by cluster size. Exact by the rule,
			not a measurement.
		</p>
	</div>

	<BarChart
		data={data}
		x="size"
		series={[
			{ key: 'quorum', label: 'nodes for a quorum', color: 'var(--chart-1)' },
			{ key: 'faults', label: 'failures tolerated', color: 'var(--copper)' },
		]}
		axis={true}
		grid={true}
		legend={true}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 36 }}
		height={240}
	/>
	<p class="axis-note tabular">x: cluster size &nbsp; y: nodes</p>

	<figcaption>
		A quorum is a majority, floor(N/2) + 1, and a cluster of 2f + 1 nodes survives f
		failures. Three nodes tolerate one failure, five tolerate two, and each step costs
		two nodes. A four-node cluster tolerates no more than a three-node one, so the odd
		size is the one to pick: you pay for a node and get nothing.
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
