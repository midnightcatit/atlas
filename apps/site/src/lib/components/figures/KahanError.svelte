<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Why summation order and compensation matter. Start a running total at 1.0 and
	 * add many copies of 1e-16. Each term is below the ulp of 1.0, so plain addition
	 * rounds every one away and the total never moves. Kahan summation keeps a
	 * compensation term for the dropped low bits and recovers the contributions.
	 * The chart plots the recovered contribution in units of 1e-16, so the ideal is
	 * the line y = n.
	 */
	const N = 1000;
	const TERM = 1e-16;

	const data: { n: number; naive: number; kahan: number }[] = [];
	let naive = 1.0;
	let kahan = 0.0;
	let comp = 0.0;
	for (let n = 0; n <= N; n++) {
		if (n % 25 === 0) {
			data.push({
				n,
				naive: Number(((naive - 1) / TERM).toFixed(2)),
				kahan: Number(((kahan - 1) / TERM).toFixed(2)),
			});
		}
		naive += TERM;
		const y = TERM - comp;
		const t = kahan + y;
		comp = t - kahan - y;
		kahan = t;
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Small terms into a large total</h3>
		<p class="lede">
			Adding 1e-16 to a running total of 1.0, a thousand times. Plain addition drops every term;
			Kahan recovers them.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="n"
			series={[
				{ key: 'naive', label: 'plain sum', color: 'var(--chart-5)' },
				{ key: 'kahan', label: 'Kahan sum', color: 'var(--chart-1)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={220}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>plain sum</span>
		<span><i style="background: var(--chart-1)"></i>Kahan sum</span>
	</div>
	<p class="axis-note tabular">
		x: terms added &nbsp; y: contribution recovered, in units of 1e-16 (ideal equals x)
	</p>
	<figcaption>
		The plain sum stays on zero: the true total is 1.0 plus a thousand billionths of a trillionth, and
		each addition rounds that away because it falls below the spacing of numbers near 1.0. Kahan keeps
		the dropped bit and the total climbs along the ideal line. The same loss hits any long sum of mixed
		magnitudes, which is why a running mean or variance deserves a compensated form.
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
