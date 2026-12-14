<script lang="ts">
	import Racer from '$lib/components/interactive/Racer.svelte';

	/**
	 * The same round trip at three distances: inside a zone, across a region, and
	 * across an ocean. The distance is one round trip and the speeds are
	 * illustrative, so the race shows the order of magnitude, a fraction of a
	 * millisecond against tens against hundreds.
	 */
	const agents = [
		{ label: 'same zone', speed: 3.33, color: 'var(--chart-1)' },
		{ label: 'cross region', speed: 0.0333, color: 'var(--chart-2)' },
		{ label: 'cross ocean', speed: 0.00909, color: 'var(--chart-5)' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>A round trip at three distances</h3>
		<p class="lede">Illustrative round-trip latency by distance. Press Race and watch the gap open.</p>
	</div>
	<Racer
		distance={1}
		unitLabel="round trip"
		{agents}
		formatSpeed={(s) => `${s} trips/ms`}
		formatTime={(ms) => (ms < 1 ? `${(ms * 1000).toFixed(0)} µs` : `${ms.toFixed(0)} ms`)}
	/>
	<figcaption>
		A round trip inside a zone is a fraction of a millisecond. Across a region it is tens of milliseconds, and across an ocean
		a hundred or more. The values are illustrative, but the ratio is the design constraint: an ocean between two services that
		talk on every request adds a hundred milliseconds to every one of them, which is why the service and the data it depends on
		are usually placed together and the copies are placed near the users.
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
