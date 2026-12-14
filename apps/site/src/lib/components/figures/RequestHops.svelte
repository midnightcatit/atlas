<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * A request from a user to a private service, hop by hop. Each hop is a place
	 * latency is added, and each is a place a cache, a health check, or a private
	 * link can change the answer.
	 */
	const steps = [
		{ label: 'Name lookup', detail: 'The client resolves the name through DNS, which may route by health or geography.' },
		{ label: 'Edge', detail: 'The request hits a cache near the user. A hit is answered here and never reaches the origin.' },
		{ label: 'Internet gateway', detail: 'On a miss, the request enters the VPC through the gateway at the region edge.' },
		{ label: 'Load balancer', detail: 'The balancer picks a healthy copy of the service and forwards the request.' },
		{ label: 'Application subnet', detail: 'The app in a private subnet handles the request and calls what it needs.' },
		{ label: 'Data', detail: 'The app reaches the database in a private subnet, or a managed service over a private link.' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>A request through the network</h3>
		<p class="lede">Step through the hops. Each one is a place latency is added, and a place a cache or a private link changes the answer.</p>
	</div>
	<TimelineStepper {steps} />
	<figcaption>
		The edge is the big lever: a cache hit answers the request a city away and skips the gateway, the balancer, and the origin
		entirely, which is most of the round trip gone. On a miss the request walks every hop, and the private link keeps the last
		one off the open internet. Reading a slow request is reading which of these hops it took.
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
