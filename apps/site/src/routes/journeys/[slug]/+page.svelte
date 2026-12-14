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

	<div class="module-grid">
		{#if data.headings.length > 1}
			<nav class="outline" aria-label="On this page">
				<p class="eyebrow">On this page</p>
				<ul>
					{#each data.headings as h (h.id)}
						<li class:sub={h.depth === 3}>
							<a href={`#${h.id}`}>{h.text}</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}

		{#each data.segments as seg, i (i)}
			{#if seg.kind === 'html'}
				<div class="prose">{@html seg.html}</div>
			{:else if seg.slug === 'diagram'}
				<div class="figure-bleed"><JourneyDiagram {journey} /></div>
			{:else if seg.slug === 'stack'}
				<div class="figure-bleed"><StackFigure {journey} /></div>
			{:else if seg.slug === 'sequence'}
				<div class="figure-bleed"><SequenceFigure {journey} /></div>
			{:else if seg.slug === 'latency'}
				<div class="figure-bleed"><LatencyFigure {journey} /></div>
			{/if}
		{/each}

		<aside class="rail">
			{#if journey.concepts.length}
				<div class="rail-block">
					<p class="eyebrow">Drill down</p>
					<ul class="concepts">
						{#each journey.concepts as c (c.slug)}
							<li>
								<a href={`/journeys/${journey.slug}/${c.slug}`}>
									<span class="ctitle">{c.title}</span>
									<span class="cled">{c.lede}</span>
									<span class="cgo">Open →</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/if}

			{#if links.length}
				<div class="rail-block">
					<p class="eyebrow">Modules it leans on</p>
					<ul class="links">
						{#each links as m (m.id)}
							<li>
								<a href={`/${m.track.slug}/${m.slug}`}>
									<span class="mid tabular">{m.id}</span>
									{m.title.split(':')[0]}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</aside>
	</div>

	<nav class="pager" aria-label="Journeys">
		<a href="/journeys">All journeys</a>
		<a class="next" href="/map">Concept map →</a>
	</nav>
</article>

<style>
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
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.4rem 0 0.6rem;
	}
	.app {
		color: var(--ink);
		font-size: var(--t-3);
		line-height: 1.5;
		max-width: 44rem;
		margin: 0;
	}
	.rail-block {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1rem;
	}
	.rail-block .eyebrow {
		display: block;
		margin-bottom: 0.55rem;
	}
	.concepts {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.concepts a {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.2rem 0.6rem;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--copper);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.6rem 0.7rem;
	}
	.concepts a:hover {
		border-color: var(--copper);
	}
	.ctitle {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 0.88rem;
	}
	.cled {
		grid-column: 1;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.cgo {
		grid-row: 1 / span 2;
		align-self: center;
		font-family: var(--font-data);
		font-size: 0.7rem;
		color: var(--copper);
	}
	.links {
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin: 0;
		padding: 0;
		font-size: 0.85rem;
	}
	.links a {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		color: var(--steel);
	}
	.links a:hover {
		color: var(--signal);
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
