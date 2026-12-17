<script lang="ts">
	import { FIGURES } from '$lib/components/figures';
	import GatedProse from '$lib/components/GatedProse.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const journey = $derived(data.journey);
	const concept = $derived(data.concept);
	const meta = $derived(data.meta);
</script>

<svelte:head>
	<title>{concept.title} · {journey.title} · metal to market</title>
	<meta name="description" content={concept.lede} />
</svelte:head>

<article class="concept">
	<nav class="crumb" aria-label="Breadcrumb">
		<a href="/journeys">Journeys</a>
		<span>/</span>
		<a href={`/journeys/${journey.slug}`}>{journey.title.split(':')[0]}</a>
	</nav>

	<header class="head">
		<p class="eyebrow">Drill-down</p>
		<h1>{concept.title}</h1>
		<p class="lede">{concept.lede}</p>
	</header>

	{#if data.segments.length}
		{#each data.segments as seg, i (i)}
			{#if seg.kind === 'html'}
				<div class="prose"><GatedProse html={seg.html} /></div>
			{:else}
				{@const Fig = FIGURES[seg.slug]}
				{#if Fig}
					<Fig />
				{/if}
			{/if}
		{/each}
	{:else}
		<div class="empty card">
			<p class="eyebrow">Planned</p>
			<p>This drill-down is on the map but not written yet.</p>
		</div>
	{/if}

	{#if meta?.references?.length}
		<section class="refs">
			<p class="eyebrow">References</p>
			<ol>
				{#each meta.references as ref, i (i)}
					<li>{ref}</li>
				{/each}
			</ol>
		</section>
	{/if}

	{#if journey.concepts.length > 1}
		<section class="others">
			<p class="eyebrow">More from {journey.title.split(':')[0]}</p>
			<ul>
				{#each journey.concepts.filter((c) => c.slug !== concept.slug) as c (c.slug)}
					<li><a href={`/journeys/${journey.slug}/${c.slug}`}>{c.title}</a></li>
				{/each}
			</ul>
		</section>
	{/if}

	<nav class="pager" aria-label="Journey">
		<a href={`/journeys/${journey.slug}`}>← Back to the journey</a>
	</nav>
</article>

<style>
	.concept {
		max-width: 52rem;
	}
	.crumb {
		display: flex;
		gap: 0.5rem;
		font-size: 0.82rem;
		color: var(--steel);
	}
	.crumb a:hover {
		color: var(--signal);
	}
	.head {
		margin: 1.4rem 0 1.6rem;
		border-bottom: 2px solid var(--copper);
		padding-bottom: 1.3rem;
	}
	.head h1 {
		font-size: clamp(1.5rem, 3.2vw, 2.1rem);
		margin: 0.4rem 0 0.6rem;
	}
	.lede {
		color: var(--steel);
		font-size: 1.02rem;
		max-width: 44rem;
	}
	.empty {
		padding: 1.2rem 1.3rem;
	}
	.refs {
		margin-top: 2.4rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
	}
	.refs ol {
		margin: 0.6rem 0 0;
		padding-left: 1.2rem;
		color: var(--steel);
		font-size: 0.9rem;
	}
	.others {
		margin-top: 2.4rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
	}
	.others ul {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.6rem 0 0;
		padding: 0;
	}
	.others a {
		display: inline-block;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.8rem;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.others a:hover {
		color: var(--ink);
		border-color: var(--signal);
	}
	.pager {
		margin-top: 2.6rem;
		padding-top: 1.4rem;
		border-top: 1px solid var(--hairline);
		font-size: 0.88rem;
	}
	.pager a:hover {
		color: var(--signal);
	}
</style>
