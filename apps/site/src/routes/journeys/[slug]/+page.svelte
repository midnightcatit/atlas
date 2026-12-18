<script lang="ts">
	import { allModules, moduleHref } from '@m2m/curriculum';
	import JourneyDiagram from '$lib/components/journeys/JourneyDiagram.svelte';
	import StackFigure from '$lib/components/journeys/StackFigure.svelte';
	import SequenceFigure from '$lib/components/journeys/SequenceFigure.svelte';
	import LatencyFigure from '$lib/components/journeys/LatencyFigure.svelte';
	import GatedProse from '$lib/components/GatedProse.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const journey = $derived(data.journey);
	const links = $derived(
		journey.modules
			.map((id) => allModules.find((m) => m.id === id))
			.filter((m): m is NonNullable<typeof m> => Boolean(m)),
	);

	// A journey whose graph nodes name modules can show its stations as a linked
	// list, so every layer has a real page to open even before the diagram hydrates.
	const stations = $derived(
		journey.graph.nodes
			.map((node) => {
				const mod = node.module ? allModules.find((m) => m.id === node.module) : undefined;
				return mod ? { id: node.id, label: node.label, mod } : null;
			})
			.filter((s): s is NonNullable<typeof s> => s !== null),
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
				<div class="prose"><GatedProse html={seg.html} /></div>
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

		{#if stations.length}
			<section class="stations" aria-label="The stations">
				<p class="eyebrow">The stations</p>
				<ol>
					{#each stations as s (s.id)}
						<li>
							<a href={moduleHref(s.mod)}>
								<span class="station-label">{s.label}</span>
								<span class="station-mod"
									><span class="tabular">{s.mod.id}</span>
									{s.mod.title.split(':')[0]}</span
								>
							</a>
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if journey.concepts.length}
			<section class="drill" aria-label="Drill down">
				<p class="eyebrow">Drill down</p>
				<ul>
					{#each journey.concepts as c (c.slug)}
						<li>
							<a href={`/journeys/${journey.slug}/${c.slug}`}>
								<span class="ctitle">{c.title}</span>
								<span class="cgo">Open →</span>
								<span class="cled">{c.lede}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<aside class="rail">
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
	/* A drill-down is content, not a sidebar note: it spans the reading column and
	   lays its cards out across the width. */
	.drill {
		grid-column: 2;
	}
	.drill > .eyebrow {
		display: block;
		margin-bottom: 0.6rem;
	}
	.drill ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.6rem;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
	}
	.drill a {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.2rem 0.6rem;
		align-content: start;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--copper);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.7rem 0.85rem;
		height: 100%;
	}
	.drill a:hover {
		border-color: var(--copper);
		transform: translateY(-2px);
	}
	/* The stations of a journey that follows one object: a numbered ladder of
	   links, one per layer, each opening the module that explains it. */
	.stations {
		grid-column: 2;
	}
	.stations > .eyebrow {
		display: block;
		margin-bottom: 0.6rem;
	}
	.stations ol {
		list-style: none;
		counter-reset: station;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.4rem;
	}
	.stations li {
		counter-increment: station;
	}
	.stations a {
		display: grid;
		grid-template-columns: 1.6rem minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 0.6rem;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--copper);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.55rem 0.8rem;
	}
	.stations a::before {
		content: counter(station, decimal-leading-zero);
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--copper);
	}
	.stations a:hover {
		border-color: var(--copper);
	}
	.station-label {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 0.9rem;
	}
	.station-mod {
		font-size: 0.78rem;
		color: var(--steel);
		text-align: right;
	}
	/* The grid drops to one main column beside the rail at 1400px, so the station
	   ladder follows the prose instead of the rail. */
	@media (max-width: 1400px) {
		.stations,
		.drill {
			grid-column: 1;
		}
	}
	@media (max-width: 640px) {
		.stations a {
			grid-template-columns: 1.6rem minmax(0, 1fr);
		}
		.station-mod {
			grid-column: 2;
			text-align: left;
		}
	}
	.ctitle {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 0.92rem;
	}
	.cled {
		grid-column: 1 / -1;
		font-size: 0.82rem;
		line-height: 1.5;
		color: var(--steel);
	}
	.cgo {
		font-family: var(--font-data);
		font-size: 0.72rem;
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
