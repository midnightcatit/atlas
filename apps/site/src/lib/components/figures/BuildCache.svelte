<script lang="ts">
	import BuildYourOwn from '$lib/components/interactive/BuildYourOwn.svelte';
	import { cacheCheck } from '$lib/components/interactive/buildChecks';
	import type { BuildExercise } from '$lib/components/interactive/buildModel';

	/**
	 * Build the read path with a cache in it. The reader places a client, a service,
	 * a cache and a store, then wires a read so it reaches the store only through
	 * the cache. The check fails if the service still connects straight to the
	 * store, which is the read path the cache exists to keep the store off.
	 */
	const exercise: BuildExercise = {
		id: 'cache',
		title: 'Build a read path',
		goal: 'Put a cache between a service and a store, and keep the store off the read path: a client reads from the service, the service reads from the cache, and the cache reaches the store only on a miss. The service must not connect straight to the store.',
		palette: ['client', 'service', 'cache', 'store'],
		check: cacheCheck,
	};
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Build your own read path</h3>
		<p class="lede">
			Place a client, a service, a cache and a store, then wire the read so it passes through the
			cache. The check wants the store reached only through the cache, not straight from the service.
		</p>
	</div>

	<BuildYourOwn {exercise} />

	<figcaption>
		This is the ladder from the figure above, cut down to one rung. The service reads from the cache;
		the cache goes to the store only when it misses. The moment the service also talks to the store
		directly, the cache stops being the bet the read path makes.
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
