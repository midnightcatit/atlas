<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Speedup against pipeline depth. The ideal line is the textbook case: a
	 * k-stage pipeline runs k times the throughput, so the line is straight. Real
	 * pipelines pay a per-stage cost (latch and clock-skew overhead, and a longer
	 * penalty when any hazard or misprediction flushes), so the curve bends and the
	 * next stage buys less than the last. An illustrative model, not a datasheet:
	 * the overhead factor is a fixed 9 percent per extra stage.
	 */
	const OVERHEAD = 0.09;
	const points = Array.from({ length: 31 }, (_, i) => {
		const depth = i + 1;
		return {
			depth,
			ideal: depth,
			realistic: Number((depth / (1 + (depth - 1) * OVERHEAD)).toFixed(2)),
		};
	});
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Depth gives speedup, and then it gives less</h3>
		<p class="lede">Throughput speedup against pipeline depth, ideal against a model with a fixed per-stage cost.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="depth"
			series={[
				{ key: 'ideal', label: 'Ideal', color: 'var(--chart-2)' },
				{ key: 'realistic', label: 'With per-stage cost', color: 'var(--chart-5)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={210}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-2)"></i>Ideal</span>
		<span><i style="background: var(--chart-5)"></i>With per-stage cost</span>
	</div>
	<p class="axis-note tabular">x: pipeline depth (stages) &nbsp; y: speedup over a single-cycle machine</p>
	<figcaption>
		This is why pipelines stopped getting deeper for a while: past a point a new stage costs more
		than it earns, and it makes every misprediction hurt more, because the guess has further to
		unwind. The numbers are indicative of the shape, not of any one chip.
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
