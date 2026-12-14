<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * Failover is a sequence, not a switch, and the recovery time is the sum of its
	 * stages. The stage people forget is the last one: the service is healthy in its
	 * new home while clients are still holding the old address.
	 */
	const steps = [
		{ label: 'Failure', detail: 'The primary stops answering. Nothing has noticed yet.' },
		{ label: 'Detect', detail: 'A health check fails enough times in a row to decide. Too eager and a blip causes a needless failover.' },
		{ label: 'Decide', detail: 'A person or an arbiter chooses to promote the standby. A quorum vote prevents two primaries.' },
		{ label: 'Promote', detail: 'The standby is made primary. If it was cold, it boots and warms; if warm, this is quick.' },
		{ label: 'Redirect', detail: 'DNS or the load balancer points at the new primary. Caches and clients lag the TTL.' },
		{ label: 'Verify', detail: 'A human confirms real traffic is served, and only then stands down the incident.' },
	];
</script>

<figure class="steps-figure">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Failover is a sequence</h3>
		<p class="lede">
			Play or step through the stages of a failover. The recovery time is the sum of them, and the
			last one, redirect, is the one most often left out of the plan.
		</p>
	</div>
	<TimelineStepper {steps} />
	<figcaption>
		Each stage is a place the recovery time hides. Detection trades against false alarms. Promotion
		trades against the cost of a warm standby. Redirect trades against the DNS time to live, and the
		real time is longer than the TTL because clients cache too. Timing the stages in a drill is how
		you replace the honest answer with a real one.
	</figcaption>
</figure>

<style>
	.steps-figure {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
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
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
