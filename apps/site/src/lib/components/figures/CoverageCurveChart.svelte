<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Bugs found against test coverage. The curve rises fast over the common paths
	 * and then bends over: the last lines are the rare branches and error paths that
	 * need deliberate tests, not more of the happy path. Illustrative shape.
	 */
	const points = Array.from({ length: 11 }, (_, i) => {
		const coverage = i * 10;
		const found = 90 * (1 - Math.exp(-coverage / 25));
		return { coverage, bugs: Number(found.toFixed(1)) };
	});
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Coverage buys less as it climbs</h3>
		<p class="lede">Bugs found as coverage rises, out of a hundred. Illustrative shape, not a measurement.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="coverage"
			series={[{ key: 'bugs', label: 'bugs found', color: 'var(--chart-4)' }]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={210}
		/>
	</div>
	<p class="axis-note tabular">x: line coverage (percent) &nbsp; y: bugs found (of 100)</p>
	<figcaption>
		The first half of the coverage finds most of the easy bugs. The tail is the error paths, the rare branches, and the off-by-one edges, and each of those needs a test aimed at it on purpose. That is why coverage is a searchlight for gaps, not a score: the number says what ran, never what was checked.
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
