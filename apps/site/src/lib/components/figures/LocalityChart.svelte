<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The staircase a working set climbs as it grows. While the set fits in L1 the
	 * miss cost is L1, then it steps up to L2, L3, and finally DRAM, and each step
	 * is a plateau rather than a slope because the hardware moves between discrete
	 * memories. The figures are the same rounded, illustrative latencies as the
	 * hierarchy figure, not a measurement of any single machine.
	 */
	const B = [1, 4, 15, 100];
	const points = [
		{ x: 0, ns: B[0] },
		{ x: 5, ns: B[0] },
		{ x: 5, ns: B[1] },
		{ x: 9, ns: B[1] },
		{ x: 9, ns: B[2] },
		{ x: 14, ns: B[2] },
		{ x: 14, ns: B[3] },
		{ x: 16, ns: B[3] },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The cliff is a staircase</h3>
		<p class="lede">
			Memory latency as the working set grows past each level of the hierarchy. Illustrative model.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="x"
			series={[{ key: 'ns', label: 'memory latency', color: 'var(--chart-5)' }]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={210}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>access latency</span>
	</div>
	<p class="axis-note tabular">
		x: log2 working set (KiB) &nbsp; y: latency (ns) &nbsp; plateaus at L1, L2, L3, DRAM
	</p>
	<figcaption>
		The flat runs are the levels holding their ground; the vertical climbs are the working set spilling
		into the next, slower memory. The lesson for code is short: keep the working set on a lower plateau,
		and the same algorithm runs several times faster with no change to its logic.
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
