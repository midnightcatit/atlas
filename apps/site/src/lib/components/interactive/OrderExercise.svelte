<script lang="ts">
	import OrderIt from './OrderIt.svelte';
	import type { OrderExercise } from './orderModel';

	/**
	 * The figure shell an order-it exercise sits in. It carries the heading, a
	 * one-line lede and a caption, and hands the exercise to the primitive. Each
	 * module's figure component names its exercise and passes the words around it,
	 * so the shell stays the same wherever the exercise is placed.
	 */
	let {
		exercise,
		lede = '',
		caption,
	}: { exercise: OrderExercise; lede?: string; caption: string } = $props();
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>{exercise.title}</h3>
		{#if lede}<p class="lede">{lede}</p>{/if}
	</div>

	<OrderIt {exercise} />

	<figcaption>{caption}</figcaption>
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
		max-width: 42rem;
	}
</style>
