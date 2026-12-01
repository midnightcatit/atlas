<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The cost of running appends into a dynamic array that doubles when full. An
	 * append is one unit of work, except at sizes 1, 2, 4, 8, and 16, where the
	 * buffer is copied and the cost jumps to the whole size. The running average
	 * settles near 2.6, which is the amortized cost per append.
	 */
	const steps = Array.from({ length: 16 }, (_, i) => i + 1);
	const cost = steps.map((i) => ((i & (i - 1)) === 0 ? i : 1));
	let total = 0;
	const points = steps.map((i, k) => {
		total += cost[k]!;
		return {
			append: i,
			perAppend: cost[k]!,
			average: Number((total / i).toFixed(2)),
		};
	});
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Most appends are cheap, and a few pay for all of them</h3>
		<p class="lede">Cost per append and the running average, for a doubling array. Illustrative unit costs.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="append"
			series={[
				{ key: 'perAppend', label: 'cost of this append', color: 'var(--chart-5)' },
				{ key: 'average', label: 'running average', color: 'var(--chart-1)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={220}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>cost of this append</span>
		<span><i style="background: var(--chart-1)"></i>running average</span>
	</div>
	<p class="axis-note tabular">x: append number (1 to 16) &nbsp; y: units of work</p>
	<figcaption>
		The spikes at 1, 2, 4, 8, and 16 are the copies. Doubling is the trick: each copy is paid for by the many cheap appends after it, so the total work stays linear and the average flattens. That flattening is the amortized O(1) append.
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
		gap: 1rem;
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
