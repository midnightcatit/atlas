<script lang="ts">
	import { stack, type Journey } from '@m2m/curriculum';

	/**
	 * The whole stack, electricity to screen, drawn as a ladder. The rungs this
	 * journey spends its time in are lit; the rest stay quiet, so the same picture
	 * works for all three journeys and shows where each one lives. Custom, in the
	 * site palette.
	 */
	let { journey }: { journey: Journey } = $props();
	const emph = $derived(new Set(journey.emphasizes));
	const rungs = [...stack].reverse();
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">The stack, electricity to screen</p>
		<h3>{journey.title}</h3>
	</div>
	<div class="ladder">
		{#each rungs as r, i (r.id)}
			<div class="rung" class:on={emph.has(r.id)}>
				<span class="idx tabular">{stack.length - 1 - i}</span>
				<div class="body">
					<div class="line">
						<span class="name">{r.name}</span>
						<span class="lat tabular">{r.latency}</span>
					</div>
					<p class="what">{r.what}</p>
				</div>
			</div>
		{/each}
	</div>
	<figcaption>
		The lit rungs are where this journey spends its time. The stack is shared, so the three journeys
		can be read against each other rung for rung.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head {
		margin-bottom: 0.8rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0;
	}
	.ladder {
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.rung {
		display: flex;
		gap: 0.7rem;
		align-items: flex-start;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--hairline);
		border-radius: 5px;
		background: var(--substrate);
		opacity: 0.62;
	}
	.rung.on {
		opacity: 1;
		background: var(--wash);
		border-left-color: var(--signal);
		border-color: color-mix(in oklab, var(--signal) 30%, var(--hairline));
	}
	.idx {
		font-size: 0.72rem;
		color: var(--steel);
		min-width: 1rem;
		padding-top: 0.1rem;
	}
	.body {
		flex: 1;
		min-width: 0;
	}
	.line {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		align-items: baseline;
	}
	.name {
		font-family: var(--font-display);
		font-size: 0.9rem;
		font-weight: 600;
	}
	.lat {
		font-size: 0.72rem;
		color: var(--copper);
		white-space: nowrap;
	}
	.what {
		margin: 0.1rem 0 0;
		font-size: 0.82rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
