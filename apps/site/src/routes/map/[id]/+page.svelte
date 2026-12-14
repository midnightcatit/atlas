<script lang="ts">
	import ConceptMap from '$lib/components/diagram/ConceptMap.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const view = $derived(data.view);
	const isCourse = $derived(view.id === 'course');
</script>

<svelte:head>
	<title>{view.title} · metal to market</title>
	<meta name="description" content={view.lede} />
</svelte:head>

<article class="map">
	<nav class="crumb" aria-label="Breadcrumb">
		{#if isCourse}
			<a href="/map">← Concept map</a>
		{:else}
			<a href="/map">← Concept map</a>
			<span>/</span>
			<span>{view.title}</span>
		{/if}
	</nav>

	<header class="head">
		<p class="eyebrow">{isCourse ? 'The course, one layer' : 'A track, its modules'}</p>
		<h1>{view.title}</h1>
		<p class="lede">{view.lede}</p>
	</header>

	<ConceptMap {view} />

	<p class="hint">
		{isCourse
			? 'Click a track to open its own map of modules.'
			: 'Click a module to open it, or go back to the course map.'}
	</p>
</article>

<style>
	.map {
		max-width: 62rem;
	}
	.crumb {
		display: flex;
		gap: 0.5rem;
		font-size: 0.82rem;
		color: var(--steel);
		margin-bottom: 1rem;
	}
	.crumb a:hover {
		color: var(--signal);
	}
	.head {
		margin-bottom: 1.4rem;
	}
	.head h1 {
		font-size: clamp(1.6rem, 3.4vw, 2.2rem);
		margin: 0.3rem 0 0.5rem;
	}
	.lede {
		color: var(--steel);
		font-size: 1rem;
		max-width: 44rem;
	}
	.hint {
		margin-top: 0.8rem;
		font-size: 0.85rem;
		color: var(--steel);
	}
</style>
