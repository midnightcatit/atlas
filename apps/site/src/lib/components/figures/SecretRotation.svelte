<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * The life of a secret, as a sequence. A secret is created once, stored in one
	 * place, handed to the workload that needs it, and used at run time. Then it is
	 * rotated, which creates a new version while the old one still works for a short
	 * overlap, and finally revoked, which kills the old version for good. Short-lived
	 * and rotated is the goal; stored forever is the bug.
	 */
	const steps = [
		{ label: 'Create', detail: 'Generate the secret at a strength the service sets, not a human.' },
		{ label: 'Store', detail: 'Write it to the secret store, encrypted at rest, with access logged.' },
		{ label: 'Distribute', detail: 'Grant the workload read access. The value is fetched at run time, never baked into an image.' },
		{ label: 'Use', detail: 'The workload reads it into memory and uses it. It is never logged and never echoed.' },
		{ label: 'Rotate', detail: 'Create a new version. The old one keeps working for a short overlap so nothing drops.' },
		{ label: 'Revoke', detail: 'Delete the old version. A leaked copy is now a dead key, not a live one.' },
	];
</script>

<figure class="steps-figure">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>The life of a secret</h3>
		<p class="lede">
			Play or step through the stages. The point of rotation is that the value that leaks is
			already old, and the window it is live keeps shrinking.
		</p>
	</div>
	<TimelineStepper {steps} />
	<figcaption>
		The best secret is one you never store: a workload identity that trades a signed token for a
		credential that expires in an hour. Where a stored secret is unavoidable, the sequence above is
		the discipline that keeps it from becoming a permanent liability.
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
