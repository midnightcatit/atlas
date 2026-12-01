<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The normal against a fat-tailed t. Same center, different tail. The point is
	 * that the middle is nearly identical and the tails are not, so a model chosen
	 * on the middle will understate the extremes. The t here has three degrees of
	 * freedom, a common rough choice for daily returns.
	 */
	function normal(x: number): number {
		return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
	}
	function studentT3(x: number): number {
		return (2 / (Math.PI * Math.sqrt(3))) * Math.pow(1 + (x * x) / 3, -2);
	}

	const data: { x: number; normal: number; t: number }[] = [];
	for (let i = -60; i <= 60; i++) {
		const x = i / 10;
		data.push({
			x: Number(x.toFixed(1)),
			normal: Number(normal(x).toFixed(4)),
			t: Number(studentT3(x).toFixed(4)),
		});
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Same middle, different tail</h3>
		<p class="lede">
			A standard normal density against a Student's t with three degrees of freedom. The tails are the
			whole difference.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="x"
			series={[
				{ key: 'normal', label: 'normal', color: 'var(--chart-5)' },
				{ key: 't', label: 'Student t, df 3', color: 'var(--chart-1)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={220}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>normal</span>
		<span><i style="background: var(--chart-1)"></i>Student t, df 3</span>
	</div>
	<p class="axis-note tabular">x: standard deviations from the mean &nbsp; y: probability density</p>
	<figcaption>
		Near zero the two curves are hard to tell apart. Past about three standard deviations the t is many
		times higher, which is the region that produces the losses a normal-based risk number never sees.
		Illustrative densities, not a fitted model.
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
