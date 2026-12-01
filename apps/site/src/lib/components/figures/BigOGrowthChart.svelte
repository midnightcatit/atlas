<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The growth classes, all on one log scale. The x axis is log2 of the input
	 * size and the y axis is log10 of the work, so a straight line is a power and a
	 * steepening curve is exponential. The counts are the textbook formulas, not a
	 * measurement.
	 */
	const ns = [1, 2, 4, 8, 16, 32];
	const lg = (v: number) => Number(Math.log10(Math.max(v, 1)).toFixed(2));
	const points = ns.map((n) => ({
		x: Math.log2(n),
		c1: 0,
		logn: lg(Math.log2(n)),
		linear: lg(n),
		nlogn: lg(n * Math.log2(n)),
		square: lg(n * n),
		exp: lg(2 ** n),
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The classes, side by side on a log scale</h3>
		<p class="lede">Work as the input grows, log10 work against log2 size. Illustrative textbook step counts.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="x"
			series={[
				{ key: 'c1', label: 'O(1)', color: 'var(--chart-8)' },
				{ key: 'logn', label: 'O(log n)', color: 'var(--chart-4)' },
				{ key: 'linear', label: 'O(n)', color: 'var(--chart-1)' },
				{ key: 'nlogn', label: 'O(n log n)', color: 'var(--chart-2)' },
				{ key: 'square', label: 'O(n squared)', color: 'var(--chart-5)' },
				{ key: 'exp', label: 'O(2 to the n)', color: 'var(--chart-7)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={230}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-8)"></i>O(1)</span>
		<span><i style="background: var(--chart-4)"></i>O(log n)</span>
		<span><i style="background: var(--chart-1)"></i>O(n)</span>
		<span><i style="background: var(--chart-2)"></i>O(n log n)</span>
		<span><i style="background: var(--chart-5)"></i>O(n squared)</span>
		<span><i style="background: var(--chart-7)"></i>O(2 to the n)</span>
	</div>
	<p class="axis-note tabular">x: log2 of n (n = 1 to 32) &nbsp; y: log10 of operations</p>
	<figcaption>
		The flat lines are the constant and the logarithm, which barely move. The straight line is linear. The curves bend upward, and the exponential leaves the picture at n equal to 32. That gap, not the absolute numbers, is what big O compares.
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
