<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * The method, stepped through over a real design (a URL shortener). Each step is
	 * the same question asked of a new problem, in the order that keeps you from
	 * designing before you know what you are designing for.
	 */
	const steps = [
		{
			label: 'Requirements',
			detail: 'Given a long URL, return a short one; given the short one, redirect. Read-heavy, low-latency on the redirect, must not collide.',
		},
		{
			label: 'Questions and constraints',
			detail: 'How long do links live? Custom codes? Global reads? Assume forever, no custom codes, global, and eventual count consistency.',
		},
		{
			label: 'Estimates',
			detail: 'Tens of millions of new links a day is a few hundred writes a second, and a hundred times that in reads is tens of thousands a second.',
		},
		{
			label: 'API',
			detail: 'Two operations: create a link and get a redirect. That is the whole contract, and it settles what the system is.',
		},
		{
			label: 'Data model',
			detail: 'One table keyed by the short code, valued by the long URL. The read path is a key lookup, so a key-value store fits.',
		},
		{
			label: 'Scale',
			detail: 'Reads dominate, so a cache absorbs the hot links. The store is small enough for one node, so replication is the only distribution needed.',
		},
		{
			label: 'Failure and trade-offs',
			detail: 'The cache is optional, a replica takes over if a node dies, and the click count is off the redirect path. The redirect never fails.',
		},
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>The method, run on a URL shortener</h3>
		<p class="lede">Step through the seven steps. The order is the method: each step narrows the next.</p>
	</div>
	<TimelineStepper {steps} />
	<figcaption>
		The same seven steps work on a chat app, a metrics pipeline, or a payment system; only the answers
		change. The value is the order, which stops you from picking a database before you know the read
		to write ratio, or a region before you know the latency budget.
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
