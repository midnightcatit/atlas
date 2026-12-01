<script lang="ts">
	import { allModules } from '@m2m/curriculum';
	import JourneyDiagram from '$lib/components/journeys/JourneyDiagram.svelte';
	import StackFigure from '$lib/components/journeys/StackFigure.svelte';
	import SequenceFigure from '$lib/components/journeys/SequenceFigure.svelte';
	import LatencyFigure from '$lib/components/journeys/LatencyFigure.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const journey = $derived(data.journey);
	const links = $derived(
		journey.modules
			.map((id) => allModules.find((m) => m.id === id))
			.filter((m): m is NonNullable<typeof m> => Boolean(m)),
	);
</script>

<svelte:head>
	<title>{journey.title} · metal to market</title>
	<meta name="description" content={journey.lede} />
</svelte:head>

<article class="journey">
	<a class="crumb" href="/journeys">← Journeys</a>

	<header class="head">
		<p class="eyebrow">Journey</p>
		<h1>{journey.title}</h1>
		<p class="app">{journey.app}</p>
	</header>

	{#each data.segments as seg, i (i)}
		{#if seg.kind === 'html'}
			<div class="prose">{@html seg.html}</div>
		{:else if seg.slug === 'diagram'}
			<JourneyDiagram {journey} />
		{:else if seg.slug === 'stack'}
			<StackFigure {journey} />
		{:else if seg.slug === 'sequence'}
			<SequenceFigure {journey} />
		{:else if seg.slug === 'latency'}
			<LatencyFigure {journey} />
		{/if}
	{/each}

	{#if links.length}
		<section class="links">
			<p class="eyebrow">Modules this journey leans on</p>
			<ul>
				{#each links as m (m.id)}
					<li>
						<a href={`/${m.track.slug}/${m.slug}`}>
							<span class="mid tabular">{m.id}</span>
							{m.title.split(':')[0]}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<nav class="pager" aria-label="Journeys">
		<a href="/journeys">All journeys</a>
		<a class="next" href="/map">Concept map →</a>
	</nav>
</article>

<style>
	.journey {
		max-width: 52rem;
	}
	.crumb {
		font-size: 0.82rem;
		color: var(--steel);
	}
	.crumb:hover {
		color: var(--signal);
	}
	.head {
		margin: 1.4rem 0 1.6rem;
		border-bottom: 2px solid var(--copper);
		padding-bottom: 1.3rem;
	}
	.head h1 {
		font-size: clamp(1.6rem, 3.4vw, 2.3rem);
		margin: 0.4rem 0 0.6rem;
	}
	.app {
		color: var(--steel);
		font-size: 1.02rem;
		max-width: 44rem;
	}
	.links {
		margin-top: 2.6rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
	}
	.links ul {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.6rem 0 0;
		padding: 0;
	}
	.links a {
		display: inline-flex;
		gap: 0.5rem;
		align-items: baseline;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.8rem;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.links a:hover {
		color: var(--ink);
		border-color: var(--signal);
	}
	.mid {
		color: var(--copper);
		font-size: 0.75rem;
	}
	.pager {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 3rem;
		padding-top: 1.4rem;
		border-top: 1px solid var(--hairline);
		font-size: 0.88rem;
	}
	.pager a:hover {
		color: var(--signal);
	}
</style>
