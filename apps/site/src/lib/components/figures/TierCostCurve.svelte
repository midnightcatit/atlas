<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Annual cost per gigabyte against how often the data is read, for a hot, a
	 * cool, and an archive tier. The hot tier is mostly storage and no retrieval
	 * fee; the archive tier is almost all storage saving and a large retrieval fee.
	 * Where the lines cross is the read frequency that decides the tier. The numbers
	 * are illustrative, chosen to show the shape, not a quote.
	 */
	const series = [
		{ label: 'hot', color: 'var(--chart-1)', fn: (reads: number) => 0.28 },
		{ label: 'cool', color: 'var(--chart-2)', fn: (reads: number) => 0.12 + 0.01 * reads },
		{ label: 'archive', color: 'var(--chart-5)', fn: (reads: number) => 0.012 + 0.1 * reads },
	];
	const money = (v: number) => {
		if (v >= 1) return `$${v.toFixed(1)}`;
		return `$${v.toFixed(3)}`;
	};
	const reads = (x: number) => (x >= 1 ? x.toFixed(0) : x.toFixed(3));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>The tier is set by how often you read</h3>
		<p class="lede">
			Illustrative annual cost per GB against reads per GB per year, log scale. Drag the reads, or
			press Race. The crossings are where the cheapest tier changes.
		</p>
	</div>
	<SliderCurve
		xMin={0.001}
		xMax={100}
		xScale="log"
		yScale="log"
		xLabel="reads per GB per year"
		yLabel="annual cost per GB"
		{series}
		formatX={reads}
		formatY={money}
		race
	/>
	<figcaption>
		Read rarely and the archive tier is cheapest, because it trades a low storage price for a high
		retrieval price you almost never pay. Read often and the hot tier wins, because the retrieval fee
		dominates. The cool tier sits between. The minimum storage duration is the trap: an archive tier
		that you read next week, and delete before the minimum, is the most expensive of the three, which
		is why a lifecycle rule should follow the access pattern and not a fixed age.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.8rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
