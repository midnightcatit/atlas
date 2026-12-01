<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Rows touched to find one value, a full scan against a b-tree lookup, both on a
	 * log scale. The scan grows one for one with the table; the tree grows with the
	 * logarithm, so the gap opens fast. The numbers are illustrative: what matters is
	 * the shape, that the gap is the whole reason an index exists.
	 */
	const sizes = [2, 3, 4, 5, 6, 7, 8, 9];
	const data = sizes.map((n) => ({
		n,
		scan: n,
		index: Number(Math.max(1, Math.log2(10 ** n) - 6).toFixed(2)),
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The gap is the point</h3>
		<p class="lede">
			Rows touched to find one value, log10 table rows on the x axis and log10 rows touched on the y
			axis. Illustrative, not a measurement.
		</p>
	</div>

	<LineChart
		data={data}
		x="n"
		series={[
			{ key: 'scan', label: 'full scan', color: 'var(--chart-7)' },
			{ key: 'index', label: 'b-tree lookup', color: 'var(--chart-1)' },
		]}
		axis={true}
		grid={true}
		legend={false}
		padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
		height={220}
	/>
	<div class="legend">
		<span><i style="background: var(--chart-7)"></i>full scan</span>
		<span><i style="background: var(--chart-1)"></i>b-tree lookup</span>
	</div>
	<p class="axis-note tabular">x: log10 rows in table &nbsp; y: log10 rows touched</p>

	<figcaption>
		A scan reads every row, so its cost tracks the table. A tree reads one page per level, so its cost
		tracks the depth, and a table a billion rows deep is only a few levels taller. An index stops
		helping when the query matches a large fraction of the table, because then the scan was the cheaper
		plan after all.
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
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
