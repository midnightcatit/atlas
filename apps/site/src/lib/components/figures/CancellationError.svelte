<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Catastrophic cancellation, made visible. The quantity (1 - cos x)/x^2 tends
	 * to 0.5, but the naive form subtracts two nearly equal numbers and loses every
	 * significant digit as x shrinks. The half-angle form 2 sin^2(x/2)/x^2 has no
	 * such subtraction and holds. Both are plotted as log10 relative error.
	 */
	function naive(x: number): number {
		return (1 - Math.cos(x)) / (x * x);
	}
	function stable(x: number): number {
		const h = Math.sin(x / 2) / (x / 2);
		return 0.5 * h * h;
	}
	function logErr(v: number): number {
		const err = Math.abs(v - 0.5) / 0.5;
		return Number(Math.log10(err > 0 ? err : 1e-18).toFixed(2));
	}

	const data: { x: number; naive: number; stable: number }[] = [];
	for (let k = 1; k <= 9; k++) {
		const x = Math.pow(10, -k);
		data.push({ x: k, naive: logErr(naive(x)), stable: logErr(stable(x)) });
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>When subtracting near-equals eats the answer</h3>
		<p class="lede">
			Relative error of two forms of (1 - cos x)/x^2 as x shrinks, both as log10 error. Lower is
			better.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="x"
			series={[
				{ key: 'naive', label: 'naive (1 - cos x)/x^2', color: 'var(--chart-5)' },
				{ key: 'stable', label: 'stable half-angle form', color: 'var(--chart-1)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 52 }}
			height={220}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>naive form</span>
		<span><i style="background: var(--chart-1)"></i>stable half-angle form</span>
	</div>
	<p class="axis-note tabular">
		x: digits of x, so x = 10^-k &nbsp; y: log10 relative error (lower is better)
	</p>
	<figcaption>
		The stable form sits at machine precision, about 1e-16, for every x. The naive form is fine for x
		near one and collapses as x shrinks: by x = 1e-8 it has lost all but a few digits, and further down
		it returns exactly zero. Same formula on paper, useless in double.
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
