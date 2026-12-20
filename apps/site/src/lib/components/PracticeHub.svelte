<script lang="ts">
	import { buildPracticeHub } from '$lib/practice-hub';
	import { session } from '$lib/session.svelte';

	/**
	 * The practice hub: a quiet index of the five ways to practise, shown above
	 * the drill launcher. Each row names the exercise type, what it is, how many
	 * exist, and where they live. The counts are read from the exercise data and
	 * the drill pool, never typed, so a new exercise changes its number.
	 */
	let { drillCount }: { drillCount: number } = $props();

	const sections = $derived(buildPracticeHub(session, drillCount));
</script>

<section class="ways" aria-labelledby="ways-title">
	<h2 id="ways-title">Ways to practise</h2>
	<ul class="ways-list">
		{#each sections as s (s.id)}
			<li class="way">
				<div class="way-head">
					<span class="way-name">{s.name}</span>
					<span class="way-count tabular">{s.count} {s.unit}</span>
				</div>
				<p class="way-blurb">{s.blurb}</p>
				{#if s.links.length}
					<p class="way-links">
						{#each s.links as l, i (l.href)}
							{#if i > 0}<span class="dot" aria-hidden="true">·</span>{/if}
							<a href={l.href}>{l.label}</a>
						{/each}
					</p>
				{/if}
			</li>
		{/each}
	</ul>
</section>

<style>
	.ways {
		max-width: 46rem;
		margin-bottom: 1.6rem;
	}
	.ways h2 {
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--steel);
		margin: 0 0 0.7rem;
	}
	.ways-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.4rem;
	}
	.way {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.55rem 0.75rem;
	}
	.way-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}
	.way-name {
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--ink);
	}
	.way-count {
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
		white-space: nowrap;
	}
	.way-blurb {
		margin: 0.15rem 0 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.way-links {
		margin: 0.3rem 0 0;
		font-size: 0.82rem;
	}
	.way-links a {
		color: var(--signal);
	}
	.way-links .dot {
		margin: 0 0.35rem;
		color: var(--hairline-strong);
	}
</style>
