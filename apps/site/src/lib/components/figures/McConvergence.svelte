<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * A Monte Carlo estimate settling onto a known value. Each path is a draw of a
	 * terminal price under geometric Brownian motion, and the payoff of a European
	 * call is averaged and discounted. The true value is the Black-Scholes price for
	 * the same parameters. The generator is seeded, so the picture is reproducible.
	 */
	function makeRng(seed: number): () => number {
		let s = seed >>> 0;
		return () => {
			s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
			return s / 4294967296;
		};
	}

	const S0 = 100;
	const K = 100;
	const R = 0.05;
	const SIGMA = 0.2;
	const T = 1;
	const TOTAL = 2000;
	const BATCH = 200;

	// Black-Scholes call value for these parameters, used as the reference line.
	const d1 = (Math.log(S0 / K) + (R + 0.5 * SIGMA * SIGMA) * T) / (SIGMA * Math.sqrt(T));
	const d2 = d1 - SIGMA * Math.sqrt(T);
	const erf = (x: number): number => {
		const s = Math.sign(x);
		const ax = Math.abs(x);
		const t = 1 / (1 + 0.3275911 * ax);
		const y =
			1 -
			((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
				t *
				Math.exp(-ax * ax);
		return s * y;
	};
	const phi = (x: number): number => 0.5 * (1 + erf(x / Math.SQRT2));
	const truth = S0 * phi(d1) - K * Math.exp(-R * T) * phi(d2);

	const rng = makeRng(424242);
	const running: number[] = [];
	let sum = 0;
	for (let i = 1; i <= TOTAL; i++) {
		const u1 = Math.max(rng(), 1e-12);
		const u2 = rng();
		const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
		const sT = S0 * Math.exp((R - 0.5 * SIGMA * SIGMA) * T + SIGMA * Math.sqrt(T) * z);
		const payoff = Math.max(sT - K, 0) * Math.exp(-R * T);
		sum += payoff;
		running.push(sum / i);
	}

	let batches = $state(1);
	const shown = $derived(
		running.slice(0, Math.min(batches * BATCH, TOTAL)).map((v, i) => ({
			n: i + 1,
			estimate: Number(v.toFixed(3)),
			truth: Number(truth.toFixed(3)),
		})),
	);
	const last = $derived(shown[shown.length - 1]?.estimate ?? 0);
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>The estimate wanders, then settles</h3>
		<p class="lede">
			A European call priced by simulation. The flat line is the Black-Scholes value for the same
			parameters.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={shown}
			x="n"
			series={[
				{ key: 'estimate', label: 'Monte Carlo estimate', color: 'var(--chart-1)' },
				{ key: 'truth', label: 'Black-Scholes value', color: 'var(--chart-5)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={340}
		/>
	</div>
	<div class="controls">
		<button type="button" onclick={() => (batches = Math.min(batches + 1, TOTAL / BATCH))}>
			Add {BATCH} paths
		</button>
		<button type="button" class="ghost" onclick={() => (batches = 1)}>Reset</button>
		<span class="readout tabular">
			paths {shown.length} · estimate {last.toFixed(2)} · true {truth.toFixed(2)}
		</span>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>Monte Carlo estimate</span>
		<span><i style="background: var(--chart-5)"></i>Black-Scholes value</span>
	</div>
	<p class="axis-note tabular">
		x: number of simulated paths &nbsp; y: discounted call value
	</p>
	<figcaption>
		The early estimate swings widely and then tightens. The error shrinks like one over the square
		root of the path count, so the first two hundred paths buy most of the movement and the last two
		hundred buy very little. Parameters are illustrative: spot 100, strike 100, rate 5 percent,
		volatility 20 percent, one year.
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
	.controls {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin-top: 0.7rem;
		flex-wrap: wrap;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.28rem 0.8rem;
		background: none;
		color: var(--ink);
		font: inherit;
		font-size: 0.8rem;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.controls .ghost {
		color: var(--steel);
	}
	.readout {
		font-size: 0.78rem;
		color: var(--steel);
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
