<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The gap between representable doubles, two ways. The absolute gap grows with
	 * the magnitude, while the relative gap is flat near 2^-52. Both are plotted as
	 * log10 of the gap so one axis can hold a line that spans many orders of
	 * magnitude next to a constant.
	 */
	function ulp(x: number): number {
		return Math.pow(2, Math.floor(Math.log2(x)) - 52);
	}

	const data: { mag: number; abs: number; rel: number }[] = [];
	for (let e = -4; e <= 12; e++) {
		const x = Math.pow(10, e);
		const u = ulp(x);
		data.push({
			mag: e,
			abs: Number(Math.log10(u).toFixed(2)),
			rel: Number(Math.log10(u / x).toFixed(2)),
		});
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Absolute gap grows, relative gap does not</h3>
		<p class="lede">
			The spacing between doubles near a value of each magnitude, as log10. Relative spacing is the
			flat line.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="mag"
			series={[
				{ key: 'abs', label: 'absolute gap', color: 'var(--chart-5)' },
				{ key: 'rel', label: 'relative gap', color: 'var(--chart-1)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 52 }}
			height={340}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>absolute gap (log10)</span>
		<span><i style="background: var(--chart-1)"></i>relative gap (log10)</span>
	</div>
	<p class="axis-note tabular">x: log10 of the value's magnitude &nbsp; y: log10 of the gap</p>
	<figcaption>
		The absolute gap rises one decade for every decade of magnitude, so a number near a trillion is
		spaced about a hundred-millionth apart, while a number near one is spaced about a
		ten-quadrillionth apart. The relative gap holds at about 2.2e-16 everywhere, which is the promise
		of floating point and the reason a tiny number added to a large one can vanish.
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
