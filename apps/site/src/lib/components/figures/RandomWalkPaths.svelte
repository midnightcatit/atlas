<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Four random walks from the same start. Each step is +1 or -1 on a fair coin,
	 * drawn from a small deterministic generator so the picture is the same every
	 * build. The walks fan out, and the width of the fan grows like the square root
	 * of the step count, which is the scaling the prose leans on.
	 */
	function makeRng(seed: number): () => number {
		let s = seed >>> 0;
		return () => {
			s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
			return s / 4294967296;
		};
	}

	const STEPS = 160;
	const PATHS = 4;
	const rng = makeRng(20261201);
	const walks: number[][] = [];
	for (let p = 0; p < PATHS; p++) {
		const walk = [0];
		for (let i = 1; i <= STEPS; i++) {
			walk.push(walk[i - 1]! + (rng() < 0.5 ? -1 : 1));
		}
		walks.push(walk);
	}

	const data: Record<string, number>[] = [];
	for (let i = 0; i <= STEPS; i++) {
		const row: Record<string, number> = { x: i };
		walks.forEach((w, p) => (row[`p${p}`] = w[i]!));
		data.push(row);
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Four walks, one rule, four histories</h3>
		<p class="lede">
			Each step is a fair coin, +1 or -1. No drift, no memory, yet the paths separate and keep
			separating.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={data}
			x="x"
			series={[
				{ key: 'p0', label: 'path 1', color: 'var(--chart-1)' },
				{ key: 'p1', label: 'path 2', color: 'var(--chart-2)' },
				{ key: 'p2', label: 'path 3', color: 'var(--chart-4)' },
				{ key: 'p3', label: 'path 4', color: 'var(--chart-5)' },
			]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={340}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>path 1</span>
		<span><i style="background: var(--chart-2)"></i>path 2</span>
		<span><i style="background: var(--chart-4)"></i>path 3</span>
		<span><i style="background: var(--chart-5)"></i>path 4</span>
	</div>
	<p class="axis-note tabular">x: step &nbsp; y: position</p>
	<figcaption>
		The expected position is zero at every step, so the average of many walks sits on the axis. The
		spread is what grows, and it grows like the square root of the step count: the same walk with four
		times the steps is only twice as wide. Simulated, illustrative.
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
		flex-wrap: wrap;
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
