<script lang="ts">
	import { LineChart, Spline } from 'layerchart';

	/**
	 * The clock-period relation as a chart. A synchronous path must fit
	 *   clock-to-Q + logic delay + setup time
	 * inside one period, and logic delay grows with the number of gate levels. So
	 * the fastest clock a path can run at falls as the logic gets deeper. Numbers
	 * are a simple model, not a datasheet: a fixed 80 ps clock-to-Q, 50 ps per
	 * level of logic, and 40 ps setup.
	 */
	const T_CQ = 0.08;
	const T_GATE = 0.05;
	const T_SETUP = 0.04;

	const points = Array.from({ length: 24 }, (_, i) => {
		const depth = i + 1;
		const ghz = 1 / (T_CQ + depth * T_GATE + T_SETUP);
		return { depth, ghz: Number(ghz.toFixed(2)) };
	});
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Deeper logic means a slower clock</h3>
		<p class="lede">
			Max clock frequency for a path, as the number of gate levels between two flip-flops grows.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="depth"
			y="ghz"
			axis={true}
			grid={true}
			legend={false}
			props={{ spline: { stroke: 'var(--chart-2)', strokeWidth: 2 } }}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={460}
		>
			{#snippet marks()}
				<Spline y="ghz" stroke="var(--chart-2)" />
			{/snippet}
		</LineChart>
	</div>
	<p class="axis-note tabular">x: gate levels between flip-flops &nbsp; y: GHz</p>
	<figcaption>
		The knee is the lesson: a handful of levels is cheap, but a path that runs twenty gates deep
		forces the clock down below a gigahertz. That is the cost of combinational depth, drawn.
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
	.axis-note {
		margin: 0.3rem 0 0;
		font-size: 0.7rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
