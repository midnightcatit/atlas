<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * A control-plane request, step by step, from the API call to a running resource.
	 * The point is that creation is a management-plane path that ends by handing work
	 * to the data plane, so a control-plane slowdown delays creation without touching
	 * traffic that is already being served.
	 */
	const steps = [
		{ label: 'API call', detail: 'You send a create request to the management endpoint with your credentials.' },
		{ label: 'Authorisation', detail: 'The identity layer checks that your token or role is allowed to make this resource.' },
		{ label: 'Quota and policy', detail: 'Limits and guardrails are checked: account quota, region policy, required tags.' },
		{ label: 'Scheduler', detail: 'A placement service picks a host in a zone, balancing capacity and spreading across failure domains.' },
		{ label: 'Data plane start', detail: 'The host starts the resource: boots the instance, pulls the image, attaches storage and network.' },
		{ label: 'Ready', detail: 'The resource reports healthy, and the control plane returns its identifier to you.' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>A create request, end to end</h3>
		<p class="lede">Step through a control-plane request. Each stage is a place the operation can be slow or fail.</p>
	</div>
	<TimelineStepper {steps} />
	<figcaption>
		Creation is a management-plane journey that ends by handing the resource to the data plane. A slow
		scheduler or a throttled API delays new resources, but traffic already flowing through the data
		plane is unaffected, which is why "the console is slow" and "the site is down" are different
		incidents. Provisioning ahead of need, rather than during a request, keeps the control plane off
		the critical path.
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
