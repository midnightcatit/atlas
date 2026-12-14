<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Price impact against order size, on log-log axes, for two shapes. The square
	 * root law is the empirical one: impact grows with the square root of size, so
	 * it is a straight line of slope one half here. A linear impact, where cost grows
	 * with size, is a steeper line of slope one. The coefficients are illustrative.
	 */
	const data: { size: number; sqrt: number; linear: number }[] = [];
	for (let e = 3; e <= 7; e++) {
		const size = Math.pow(10, e);
		const impactSqrt = 0.05 * Math.sqrt(size);
		const impactLinear = 0.0005 * size;
		data.push({
			size: e,
			sqrt: Number(Math.log10(impactSqrt).toFixed(2)),
			linear: Number(Math.log10(impactLinear).toFixed(2)),
		});
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Impact grows like the square root of size</h3>
		<p class="lede">
			Two impact models on log-log axes: the empirical square root against a naive linear cost. Slope
			shows the exponent.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="size"
			series={[
				{ key: 'sqrt', label: 'square-root impact', color: 'var(--chart-1)' },
				{ key: 'linear', label: 'linear impact', color: 'var(--chart-5)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 52 }}
			height={340}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>square-root impact</span>
		<span><i style="background: var(--chart-5)"></i>linear impact</span>
	</div>
	<p class="axis-note tabular">x: log10 order size &nbsp; y: log10 impact in basis points</p>
	<figcaption>
		The square-root line has slope one half, so a hundredfold larger order costs only ten times as much.
		The linear model is far too pessimistic for large orders and would make any sizeable trade look
		impossible. The real shape is closer to the square root, which is why execution splits a large order
		rather than avoiding it. Illustrative coefficients.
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
