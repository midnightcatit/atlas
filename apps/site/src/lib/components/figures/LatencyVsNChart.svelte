<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Time against input size for three shapes on one machine. The constants are
	 * generous to the linear and n log n versions, so this is a fair picture, not a
	 * loaded one: 5 ns per item linear, 8 ns per item times log2 n, and 1 ns per
	 * pair for the quadratic. The y axis is log10 of microseconds.
	 */
	const ns = [10, 100, 1_000, 10_000, 100_000];
	const us = (v: number) => Number(Math.log10(Math.max(v, 1e-4)).toFixed(2));
	const points = ns.map((n) => ({
		n,
		linear: us(5 * n * 1e-3),
		nlogn: us(8 * n * Math.log2(n) * 1e-3),
		square: us(1 * n * n * 1e-3),
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The quadratic is fine until it is not</h3>
		<p class="lede">Time against input size for three shapes, log10 microseconds. Illustrative, with equal per-step costs.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="n"
			series={[
				{ key: 'linear', label: 'O(n)', color: 'var(--chart-1)' },
				{ key: 'nlogn', label: 'O(n log n)', color: 'var(--chart-2)' },
				{ key: 'square', label: 'O(n squared)', color: 'var(--chart-5)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={340}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>O(n)</span>
		<span><i style="background: var(--chart-2)"></i>O(n log n)</span>
		<span><i style="background: var(--chart-5)"></i>O(n squared)</span>
	</div>
	<p class="axis-note tabular">x: input size (10 to 100,000) &nbsp; y: log10 of time (microseconds)</p>
	<figcaption>
		At ten items the three lines are close, and the quadratic is not the slowest. Near a hundred they cross, and past that the quadratic leaves the others behind. Complexity is a statement about the far right of this chart, which is exactly the part you cannot see when you test on small data.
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
