<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Backpressure as a knee. Below the consumer's capacity every offered request is
	 * served; above it, service is pinned at capacity and the rest is rejected (or
	 * queued until memory says otherwise). Drag the offered load across the knee and
	 * watch the served line go flat while the rejected line climbs. Illustrative
	 * capacity of 60 requests per second.
	 */
	const capacity = 60;
	const series = [
		{ label: 'served', color: 'var(--chart-1)', fn: (load: number) => Math.min(load, capacity) },
		{ label: 'rejected or queued', color: 'var(--copper)', fn: (load: number) => Math.max(0, load - capacity) },
	];
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>The knee where backpressure starts</h3>
		<p class="lede">
			Offered load along the x axis, requests per second served or refused along the y. Capacity here
			is an illustrative 60 per second. Drag or race the load past the knee.
		</p>
	</div>
	<SliderCurve
		xMin={0}
		xMax={120}
		xLabel="offered load (req/s)"
		yLabel="requests / s"
		{series}
		formatX={(x) => String(Math.round(x))}
		formatY={(y) => String(Math.round(y))}
		race
	/>
	<figcaption>
		Past the knee the extra load does not become extra throughput; it becomes a longer queue or a pile
		of errors. A bounded queue makes the producer feel that, by blocking or by refusing. An unbounded
		one hides it until the process runs out of memory, and then everything queued is lost at once.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
	}
	.head h3 {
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
