<script lang="ts">
	import Racer from '$lib/components/interactive/Racer.svelte';

	/**
	 * The same single read from three places: a block device attached to the
	 * machine, an object store in the same region, and an object store across an
	 * ocean. The distance is one operation and the speeds are illustrative, so the
	 * race shows the order of magnitude, tens of microseconds against tens of
	 * milliseconds against hundreds. That gap is why a database runs on a block
	 * device and not on an object store.
	 */
	const agents = [
		{ label: 'block device (warm)', speed: 100, color: 'var(--chart-1)' },
		{ label: 'object, same region', speed: 0.05, color: 'var(--chart-2)' },
		{ label: 'object, cross-region', speed: 0.005, color: 'var(--chart-5)' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>One read, three places</h3>
		<p class="lede">Illustrative latency of one read from a block device and from object storage, local and far.</p>
	</div>
	<Racer
		distance={1}
		unitLabel="operation"
		{agents}
		formatSpeed={(s) => `${s} ops/ms`}
		formatTime={(ms) => (ms < 1 ? `${(ms * 1000).toFixed(0)} µs` : `${ms.toFixed(0)} ms`)}
	/>
	<figcaption>
		A warm read from a block device attached to the machine is tens of microseconds. The same read
		from an object store in the same region is tens of milliseconds, a thousand times slower, and
		from an object store across an ocean it is a hundred milliseconds or more. The values are
		illustrative, but the order of magnitude is the design constraint: a database that seeks and
		rewrites constantly cannot live on object storage, and that is a property of the medium, not of
		the code.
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
