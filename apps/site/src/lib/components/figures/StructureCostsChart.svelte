<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Steps per lookup as the collection grows, plotted on a log scale so the
	 * shapes can share one picture. A linear scan climbs with n; binary search and
	 * a balanced tree climb with the log of n, which on a log axis is a gentle
	 * slope; a hash table stays flat. The counts are the textbook step counts, not
	 * a measurement of any machine, and they set the curve while the cache sets
	 * the constant on top.
	 */
	const ns = [10, 100, 1_000, 10_000, 100_000, 1_000_000];
	const log10 = (v: number) => Number(Math.log10(Math.max(v, 1)).toFixed(3));
	const points = ns.map((n) => ({
		n,
		scan: log10(n),
		binary: log10(Math.log2(n)),
		tree: log10(Math.log2(n)),
		hash: 0,
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Four structures, four curves</h3>
		<p class="lede">Work per lookup as the collection grows, on a log scale. Illustrative textbook step counts.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="n"
			series={[
				{ key: 'scan', label: 'array scan', color: 'var(--chart-5)' },
				{ key: 'binary', label: 'binary search', color: 'var(--chart-2)' },
				{ key: 'tree', label: 'balanced tree', color: 'var(--chart-4)' },
				{ key: 'hash', label: 'hash lookup', color: 'var(--chart-1)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={340}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>array scan</span>
		<span><i style="background: var(--chart-2)"></i>binary search</span>
		<span><i style="background: var(--chart-4)"></i>balanced tree</span>
		<span><i style="background: var(--chart-1)"></i>hash lookup</span>
	</div>
	<p class="axis-note tabular">x: number of items (10 to 1,000,000) &nbsp; y: log10 of steps per lookup</p>
	<figcaption>
		At ten items the scan and the hash table are one step apart, which is why the constant matters when n is small. By a million items the scan is a million steps and the others are a handful. The two log curves overlap because a balanced tree lookup is a binary search with pointers.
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
	.plot {
		margin-top: 0.6rem;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 1.1rem;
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
