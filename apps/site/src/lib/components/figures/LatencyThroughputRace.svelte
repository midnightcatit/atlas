<script lang="ts">
	import Racer from '$lib/components/interactive/Racer.svelte';

	/**
	 * The latency against throughput picture. The same amount of work, two ways of
	 * handling it: one request at a time, which is the lowest latency but the least
	 * work per tick, and in batches, which moves far more work in the same time and
	 * makes every request in a batch wait for the batch to fill. The race is the
	 * throughput; the caption carries the latency cost the race cannot show.
	 */
	const agents = [
		{ label: 'one at a time', speed: 1, color: 'var(--chart-1)' },
		{ label: 'in batches', speed: 32, color: 'var(--chart-5)' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Throughput is not latency</h3>
		<p class="lede">
			The same batch of work, handled one request at a time and handled in batches of about
			thirty. Watch who finishes the work first.
		</p>
	</div>
	<Racer
		distance={10000}
		unitLabel="requests"
		{agents}
		formatSpeed={(s) => `${s} req/ms`}
		formatTime={(ms) => `${ms.toFixed(ms < 1000 ? 1 : 0)} ms`}
	/>
	<figcaption>
		The batched design moves about thirty times the work in the same window, which is throughput.
		The price is that a request arriving just after a batch closed waits for the next one to fill,
		so its own latency went up. A real system picks a batch window: long enough to amortise the
		per-batch cost, short enough that no single request waits too long. The speeds here are
		illustrative, chosen to make the ratio visible.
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
