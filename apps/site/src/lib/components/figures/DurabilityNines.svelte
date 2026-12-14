<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Nines of durability against the number of independent copies, when one copy
	 * is lost with a probability of one percent a year. Copies multiply the loss
	 * probability down, so the nines add up linearly. Real object stores reach eleven
	 * nines with erasure coding, which stores the same protection as many copies for
	 * less space. Arithmetic, not a datasheet.
	 */
	const rows = [1, 2, 3, 4, 5, 6].map((copies) => ({
		copies: `${copies} ${copies === 1 ? 'copy' : 'copies'}`,
		nines: copies * 2,
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Each copy adds two nines</h3>
		<p class="lede">
			Nines of durability against independent copies, when one copy is lost with probability one
			percent a year. Arithmetic, not a datasheet.
		</p>
	</div>

	<BarChart
		data={rows}
		x="copies"
		y="nines"
		series={[{ key: 'nines', label: 'nines of durability', color: 'var(--chart-1)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 40 }}
		height={230}
	/>

	<figcaption>
		If one copy is lost with probability one percent a year, two independent copies are lost with
		probability a ten-thousandth of that, and the nines add up. Eleven nines, the figure object
		storage advertises, is about six independent copies at this per-copy rate, or erasure coding
		that stores the same protection for less space. The word that carries the weight is
		independent: copies in one building share its power and its network, and a single event can take
		them together.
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
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
