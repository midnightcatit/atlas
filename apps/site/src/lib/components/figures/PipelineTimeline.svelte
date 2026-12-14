<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * One request along the pipeline, stage by stage, with the cost each stage adds.
	 * The point is the spread: the machine stages at the front are nanoseconds, the
	 * network stages in the middle are microseconds, and the fleet stages at the end
	 * are milliseconds and more, so the sum is dominated by the far end.
	 */
	const steps = [
		{ label: 'A bit holds', detail: 'A voltage above or below a threshold, held for a clock cycle. Below a nanosecond.' },
		{ label: 'An instruction runs', detail: 'Fetch, decode, execute, maybe several at once in the pipeline. A few nanoseconds each.' },
		{ label: 'A cache or DRAM answers', detail: 'A cache hit is a few nanoseconds; a miss to DRAM is about a hundred times that.' },
		{ label: 'A syscall crosses into the kernel', detail: 'Reading a file or sending a packet means a kernel crossing, hundreds of nanoseconds.' },
		{ label: 'A packet goes on the wire', detail: 'The NIC and the stack move bytes into frames and packets. Inside a datacenter, tens of microseconds.' },
		{ label: 'The service does the work', detail: 'The edge, the load balancer, and the app server handle the request, in single-digit milliseconds.' },
		{ label: 'The fleet agrees', detail: 'The state is read, and a cross-region replication or a consensus step waits a round trip, tens of milliseconds and up.' },
		{ label: 'The answer comes back', detail: 'The reply travels the same line home. The user waited for the sum of every stage.' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>One request, along the line</h3>
		<p class="lede">Step through the pipeline. Each stage adds to the total the user waits for.</p>
	</div>
	<TimelineStepper {steps} />
	<figcaption>
		The stages at the front cost nanoseconds and the stages at the far end cost milliseconds, so by the
		time a request reaches the fleet the early work is rounding error. That is why the biggest win on a
		slow path is usually to cross fewer stages, not to make one stage faster: a cache hit skips the
		database, and serving near the user skips the cross-region hop. The costs are illustrative.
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
