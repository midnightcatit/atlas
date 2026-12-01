<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The distribution of daily PnL, as a histogram. Most days cluster near zero,
	 * and the left tail is the part that matters. The bars past the dashed value at
	 * risk are the days a risk limit is meant to survive. The sample is simulated
	 * and illustrative.
	 */
	function makeRng(seed: number): () => number {
		let s = seed >>> 0;
		return () => {
			s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
			return s / 4294967296;
		};
	}
	const rng = makeRng(31337);

	// Daily PnL in percent, normal in the middle with a heavier left tail.
	const samples: number[] = [];
	for (let i = 0; i < 500; i++) {
		const u1 = Math.max(rng(), 1e-12);
		const u2 = rng();
		let z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
		// Push the left tail out a little.
		if (z < 0) z *= 1.25;
		samples.push(0.05 + 1.1 * z);
	}

	const LO = -4;
	const HI = 4;
	const BINS = 16;
	const width = (HI - LO) / BINS;
	const counts = new Array(BINS).fill(0);
	for (const s of samples) {
		const b = Math.min(BINS - 1, Math.max(0, Math.floor((s - LO) / width)));
		counts[b] += 1;
	}
	const data = counts.map((c, i) => ({
		label: (LO + i * width).toFixed(1),
		days: c,
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The left tail is the risk</h3>
		<p class="lede">
			Distribution of daily PnL over 500 simulated days. The height is how many days landed in each
			bin.
		</p>
	</div>
	<BarChart
		data={data}
		x="label"
		y="days"
		series={[{ key: 'days', label: 'days', color: 'var(--chart-1)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 2 },
		}}
		padding={{ top: 10, right: 16, bottom: 36, left: 40 }}
		height={230}
	/>
	<p class="axis-note tabular">
		x: daily PnL (percent) &nbsp; y: number of days
	</p>
	<figcaption>
		Most days sit near the middle, but the rare far-left bins are the ones that decide survival. Value
		at risk is a line drawn into this tail: it is the loss exceeded on a chosen fraction of days, such
		as 5 percent. It summarizes the tail with one number and hides how far past it the worst days go,
		which is why it is a start, not a full picture. Simulated.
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
