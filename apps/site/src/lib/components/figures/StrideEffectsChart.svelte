<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Cost per element as the stride grows, the shape a benchmark harness produces.
	 * Small strides are fast and flat; a stride near the cache line size starts
	 * wasting the line, and a large power-of-two stride collapses onto one cache set.
	 * The numbers are an illustrative model, not a measurement of any machine.
	 */
	const points = [
		{ stride: 1, ns: 0.5 },
		{ stride: 2, ns: 0.5 },
		{ stride: 4, ns: 0.7 },
		{ stride: 8, ns: 1.0 },
		{ stride: 16, ns: 2.2 },
		{ stride: 32, ns: 4.0 },
		{ stride: 64, ns: 7.0 },
		{ stride: 128, ns: 11.0 },
		{ stride: 256, ns: 15.0 },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Two cliffs: the line size, then the power of two</h3>
		<p class="lede">Cost per element against stride, from a sweep harness. Illustrative model.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="stride"
			series={[{ key: 'ns', label: 'ns per element', color: 'var(--chart-5)' }]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={210}
		/>
	</div>
	<p class="axis-note tabular">x: stride in elements &nbsp; y: ns per element</p>
	<figcaption>
		Small strides ride the cache line for free. Past the line size, every step fetches a fresh line and the cost climbs. The worst case is a large power-of-two stride, which maps every access to one set. The sweep harness exists to show you which cliff your loop is standing on.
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
