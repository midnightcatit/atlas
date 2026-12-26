<script lang="ts">
	import { page } from '$app/state';
	import ConceptMap from '$lib/components/diagram/ConceptMap.svelte';
	import { findView } from '$lib/map/views';
	import { session } from '$lib/session.svelte';

	// Rebuilt from the id and the session, so the map reflects what the reader
	// may see rather than what the prerender froze at build time.
	const view = $derived(findView(page.params.id ?? '', session));
	const isCourse = $derived(view?.id === 'course');
</script>

<svelte:head>
	<title>{view ? `${view.title} · metal to market` : 'Concept map · metal to market'}</title>
	{#if view}<meta name="description" content={view.lede} />{/if}
</svelte:head>

{#if view}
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
			<p class="eyebrow">{isCourse ? 'The course, one layer' : 'A track, wired by prerequisite'}</p>
			<h1>{view.title}</h1>
			<p class="lede">{view.lede}</p>
		</header>

		<ConceptMap {view} />

		<p class="hint">
			{isCourse
				? 'Click a track to open its own map of modules.'
				: 'An arrow is a prerequisite: read the module it starts from first. Click a module to open it, or go back to the course map.'}
		</p>
	</article>
{/if}

<style>
	.map {
		max-width: none;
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
