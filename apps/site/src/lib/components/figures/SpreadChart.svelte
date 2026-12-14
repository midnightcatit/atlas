<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Quoted and effective spread across a trading session, in ticks. The quoted
	 * spread is the headline bid-ask gap; the effective spread is what takers
	 * actually paid relative to the midpoint. The U shape, wide at the open and
	 * close and tight in the middle, is a real pattern. The values are illustrative.
	 */
	const data: { t: number; quoted: number; effective: number }[] = [];
	for (let t = 0; t < 60; t += 2) {
		const quoted = 1.2 + 2.3 * (((t - 30) * (t - 30)) / 900);
		const effective = 0.74 * quoted + 0.1;
		data.push({
			t,
			quoted: Number(quoted.toFixed(2)),
			effective: Number(effective.toFixed(2)),
		});
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The spread has a shape</h3>
		<p class="lede">
			Quoted and effective spread over a session, in ticks. Wide when the market opens and closes,
			tight in the middle.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="t"
			series={[
				{ key: 'quoted', label: 'quoted spread', color: 'var(--chart-5)' },
				{ key: 'effective', label: 'effective spread', color: 'var(--chart-1)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={340}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-5)"></i>quoted spread</span>
		<span><i style="background: var(--chart-1)"></i>effective spread</span>
	</div>
	<p class="axis-note tabular">x: minutes into the session &nbsp; y: spread in ticks</p>
	<figcaption>
		The effective spread sits below the quoted one because some trades execute inside the quote, at the
		midpoint or against hidden size, so the taker pays less than the headline gap. Both widen when
		uncertainty is highest, at the open and the close, which is exactly when liquidity providers demand
		the most for taking the other side.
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
