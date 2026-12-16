<script lang="ts">
	import TraceMap from '$lib/components/interactive/TraceMap.svelte';

	/**
	 * The percentile trace: the same illustrative distribution the curve draws,
	 * walked one rank at a time from the median out into the tail. Each step is a
	 * percentile and the latency at that rank, so the reader sees the climb the
	 * average hides.
	 */
	const steps = [
		{
			title: 'p50',
			detail:
				'Half the requests finish faster than this. The median is the number you get when someone says a typical request.',
			state: '~1.2 µs',
		},
		{
			title: 'p90',
			detail: 'Nine in ten finish faster. Still near the floor, and the tail has begun to show.',
			state: '~3.4 µs',
		},
		{
			title: 'p99',
			detail:
				'One in a hundred is slower than this. It is the number a client notices, and the average has already stopped describing it.',
			state: '~12 µs',
		},
		{
			title: 'p99.9',
			detail:
				'One in a thousand, and the one that hurts. A pause, a cold miss, a thread scheduled away at the wrong moment.',
			state: '~48 µs',
		},
		{
			title: 'p99.99',
			detail:
				'One in ten thousand. At this depth the tail is the system, not noise, and it is what you set a budget against.',
			state: '~210 µs',
		},
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Walking the percentile trace</h3>
		<p class="lede">
			Step from the median out into the tail. Each step is a percentile of the same distribution, and
			the value shown is the latency at that rank.
		</p>
	</div>

	<TraceMap {steps} label="Percentile trace" />

	<figcaption>
		The values are the same illustrative curve the chart above draws, read at a few ranks. The average
		sits somewhere near the middle of the distribution and describes none of the tail, which is the
		point the module keeps returning to.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
