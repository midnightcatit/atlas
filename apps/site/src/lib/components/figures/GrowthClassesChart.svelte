<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The six common growth classes on one log10 axis. A constant and a logarithm
	 * barely move, a linear and an n log n cost crawl upward, a quadratic climbs
	 * steeply, and an exponential is a wall: at 64 items it is past 10^19 steps. The
	 * axis is log10 of operations, so a straight line is a polynomial and the
	 * exponential bends away as it runs off the page. The counts are textbook step
	 * counts, not a measurement of any machine.
	 */
	const sizes = [2, 4, 8, 16, 32, 64];
	const log10 = (v: number) => Number(Math.log10(Math.max(v, 1e-9)).toFixed(3));
	const points = sizes.map((n) => ({
		n,
		constant: log10(1),
		log: log10(Math.log2(n) + 1),
		linear: log10(n),
		nlogn: log10(n * (Math.log2(n) + 1)),
		square: log10(n * n),
		expo: log10(2 ** n),
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The six shapes on one axis</h3>
		<p class="lede">
			Operations against the input size n, with the y axis the log10 of operations. Textbook step
			counts, not a measurement.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="n"
			series={[
				{ key: 'constant', label: 'O(1)', color: 'var(--chart-1)' },
				{ key: 'log', label: 'O(log n)', color: 'var(--chart-2)' },
				{ key: 'linear', label: 'O(n)', color: 'var(--chart-3)' },
				{ key: 'nlogn', label: 'O(n log n)', color: 'var(--chart-4)' },
				{ key: 'square', label: 'O(n squared)', color: 'var(--chart-5)' },
				{ key: 'expo', label: 'O(2 to the n)', color: 'var(--chart-7)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={340}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>O(1) constant</span>
		<span><i style="background: var(--chart-2)"></i>O(log n)</span>
		<span><i style="background: var(--chart-3)"></i>O(n)</span>
		<span><i style="background: var(--chart-4)"></i>O(n log n)</span>
		<span><i style="background: var(--chart-5)"></i>O(n squared)</span>
		<span><i style="background: var(--chart-7)"></i>O(2 to the n)</span>
	</div>
	<p class="axis-note tabular">x: input size n (2 to 64) &nbsp; y: log10 of operations</p>
	<figcaption>
		At two items the six classes are within a step of each other, which is why the choice rarely shows
		at small sizes. By sixty-four items the exponential is far past every other line, and the quadratic
		is already the second steepest. The gaps open only as n grows, and that growth is what the notation
		measures.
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
