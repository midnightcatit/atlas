<script lang="ts">
	/**
	 * The "which do you give up" explorer. A store spread across machines cannot be
	 * consistent, available, and partition-tolerant at once when the network splits.
	 * Pick the property to drop and the figure names the two you keep and what
	 * breaks. The CAP trade as a choice, not a definition to memorize.
	 */
	interface Choice {
		key: 'C' | 'A' | 'P';
		label: string;
		breaks: string;
	}
	const choices: Choice[] = [
		{
			key: 'C',
			label: 'Consistency',
			breaks:
				'Nodes may answer with the value each one happens to hold, so two reads of the same key can disagree until the writes catch up.',
		},
		{
			key: 'A',
			label: 'Availability',
			breaks:
				'A node that cannot reach the others must refuse the request, so the cluster turns some users away rather than risk a wrong answer.',
		},
		{
			key: 'P',
			label: 'Partition tolerance',
			breaks:
				'The system assumes the network never splits. It will, so the assumption is the bug, which is why this is the one almost nobody can drop.',
		},
	];
	let lost = $state<'C' | 'A' | 'P'>('P');
	const kept = $derived(choices.filter((c) => c.key !== lost).map((c) => c.label));
	const current = $derived(choices.find((c) => c.key === lost)!);
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>Which do you give up</h3>
		<p class="lede">
			A store across machines, while the network splits, keeps two of these and loses the third.
			Choose the one to drop.
		</p>
	</div>

	<div class="ring">
		{#each choices as c (c.key)}
			<button
				type="button"
				class:lost={c.key === lost}
				aria-pressed={c.key === lost}
				onclick={() => (lost = c.key)}
			>
				<span class="key">{c.key}</span>
				<span class="name">{c.label}</span>
			</button>
		{/each}
	</div>

	<div class="readout">
		<p class="keep"><span class="eyebrow">You keep</span> {kept.join(' and ')}.</p>
		<p class="break">{current.breaks}</p>
	</div>

	<figcaption>
		Partition tolerance is the one you cannot really drop, because networks split whether you
		plan for it or not. So the operative choice is between consistency and availability, and it
		only applies while the split lasts.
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
	.ring {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	.ring button {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		font: inherit;
		padding: 0.5rem 0.9rem;
		cursor: pointer;
	}
	.ring button:hover {
		border-color: var(--signal);
	}
	.ring button.lost {
		border-color: var(--copper);
		background: color-mix(in oklab, var(--copper) 12%, transparent);
	}
	.key {
		font-family: var(--font-data);
		font-size: 0.95rem;
		font-weight: 700;
		color: var(--copper);
	}
	.ring button.lost .key,
	.ring button.lost .name {
		color: var(--copper);
	}
	.name {
		font-size: 0.88rem;
	}
	.readout {
		margin-top: 1rem;
		padding: 0.7rem 0.9rem;
		border-left: 2px solid var(--signal);
		background: var(--wash);
		border-radius: 0 var(--radius) var(--radius) 0;
	}
	.keep {
		margin: 0;
		font-size: 0.9rem;
	}
	.keep .eyebrow {
		margin-right: 0.4rem;
	}
	.break {
		margin: 0.35rem 0 0;
		font-size: 0.88rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
