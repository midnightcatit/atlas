<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Query latency against data size for three access patterns. A single-node
	 * indexed read grows slowly with the data, because the index gets deeper. A
	 * partitioned keyed read stays flat, because the key decides the one machine.
	 * A scan that must touch every partition grows with the data, which is the
	 * scatter-gather cost. The constants are illustrative, chosen to show the shape.
	 */
	const series = [
		{ label: 'single node, indexed', color: 'var(--chart-1)', fn: (gb: number) => 1 + 0.4 * Math.log2(gb) },
		{ label: 'partitioned, by key', color: 'var(--chart-4)', fn: () => 2 },
		{ label: 'partitioned, scan all', color: 'var(--chart-5)', fn: (gb: number) => 5 + 0.0008 * gb },
	];
	const fmt = (y: number) => {
		if (y >= 1000) return `${(y / 1000).toFixed(1)} s`;
		if (y >= 1) return `${y.toFixed(0)} ms`;
		return `${(y * 1000).toFixed(0)} µs`;
	};
	const size = (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(0)} TB` : `${x.toFixed(0)} GB`);
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Partitioning, and the scan it does not fix</h3>
		<p class="lede">
			Illustrative query latency against data size, log scale. Drag the size, or press Race. A keyed read stays flat; a
			scan does not.
		</p>
	</div>
	<SliderCurve
		xMin={1}
		xMax={100000}
		xScale="log"
		yScale="log"
		xLabel="data size"
		yLabel="query latency"
		{series}
		formatX={size}
		formatY={fmt}
		race
	/>
	<figcaption>
		A keyed read stays flat as the data grows, because the key sends the query to one machine and the machine does not get
		slower just because its neighbours hold more. A single-node indexed read grows slowly, because a deeper index is a longer
		lookup. A scan that must touch every partition grows with the data, which is the scatter-gather cost, and it is why a
		key-value store cannot do an aggregate and a warehouse, built for exactly that scan, exists. Partitioning fixes the first
		two and does nothing for the third.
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
