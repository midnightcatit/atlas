<script lang="ts">
	import BuildYourOwn from '$lib/components/interactive/BuildYourOwn.svelte';
	import { rateLimiterCheck } from '$lib/components/interactive/buildChecks';
	import type { BuildExercise } from '$lib/components/interactive/buildModel';

	/**
	 * Build your own limiter, before the page shows the real one. The reader wires
	 * the request path the rest of the design hangs on: a client, a gateway, a
	 * limiter, and the counter store the limiter counts against. The check reads the
	 * wiring, not the names, so a service is a service until the reader names it.
	 */
	const exercise: BuildExercise = {
		id: 'rate-limiter',
		title: 'Build a limiter',
		goal: 'Wire the request path a limiter sits on: a client calls a gateway, the gateway checks a limiter, and the limiter counts against a counter store. Name the pieces and label each connection with the interface it carries.',
		palette: ['client', 'service', 'store'],
		check: rateLimiterCheck,
	};
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Build your own limiter</h3>
		<p class="lede">
			Before the design below hands you one, build the shape yourself: place the pieces and draw the
			path a request takes. The check looks for one request line, client to gateway to limiter to the
			counter store.
		</p>
	</div>

	<BuildYourOwn {exercise} />

	<figcaption>
		Every limiter is this path with more detail bolted on. The gateway decides who the caller is, the
		limiter runs the check, and the counter store holds the one number every server shares. Name the
		two services gateway and limiter to keep them apart.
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
