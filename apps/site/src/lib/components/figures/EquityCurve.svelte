<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * An equity curve and its running peak. The gap between the two is the
	 * drawdown: the fall from the highest point reached so far. The path is
	 * simulated from a seeded generator and is illustrative, not a real strategy.
	 */
	function makeRng(seed: number): () => number {
		let s = seed >>> 0;
		return () => {
			s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
			return s / 4294967296;
		};
	}
	const rng = makeRng(7777);
	const data: { t: number; equity: number; peak: number }[] = [];
	let equity = 100;
	let peak = 100;
	for (let t = 0; t <= 240; t++) {
		const u1 = Math.max(rng(), 1e-12);
		const u2 = rng();
		const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
		// A positive drift, with a rough stretch in the middle.
		const drift = t > 90 && t < 130 ? -0.0018 : 0.0011;
		equity *= 1 + drift + 0.008 * z;
		peak = Math.max(peak, equity);
		data.push({
			t,
			equity: Number(equity.toFixed(2)),
			peak: Number(peak.toFixed(2)),
		});
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The curve, and the valleys that matter</h3>
		<p class="lede">
			An equity curve against its running peak. The vertical gap is the drawdown. Simulated,
			illustrative.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="t"
			series={[
				{ key: 'equity', label: 'equity', color: 'var(--chart-1)' },
				{ key: 'peak', label: 'running peak', color: 'var(--steel)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={230}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>equity</span>
		<span><i style="background: var(--steel)"></i>running peak</span>
	</div>
	<p class="axis-note tabular">x: day &nbsp; y: index level, starting at 100</p>
	<figcaption>
		The peak only rises, so the distance below it is the drawdown at every point. The deepest gap, the
		maximum drawdown, is the number that decides whether a strategy survives, because it is what a
		person has to sit through and what a risk limit has to allow. A final number can be good while the
		path is unlivable.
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
