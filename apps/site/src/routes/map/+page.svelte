<script lang="ts">
	import { onMount } from 'svelte';
	import { tracks } from '@m2m/curriculum';
	import TrackProgressFigure from '$lib/components/figures/TrackProgressFigure.svelte';
	import { trackColor } from '$lib/tokens';

	type MapComponent = typeof import('$lib/components/map/MapFlow.svelte')['default'];
	let Map = $state<MapComponent | null>(null);

	onMount(async () => {
		Map = (await import('$lib/components/map/MapFlow.svelte')).default;
	});
</script>

<svelte:head>
	<title>Concept map · metal to market</title>
</svelte:head>

<header class="head">
	<p class="eyebrow">The spine, one picture</p>
	<h1>Concept map</h1>
	<p class="lede">
		The whole spine, generated from the curriculum data and drawn on the same engine as the
		journeys. It opens as a summary: expand a track to reveal its modules, then click one to open it.
	</p>
</header>

<TrackProgressFigure />

{#if Map}
	{@const C = Map}
	<C />
{:else}
	<div class="fallback">
		{#each tracks as t (t.id)}
			<div class="ft">
				<strong>{t.title}</strong>
				<span>{t.modules.length} modules</span>
			</div>
		{/each}
	</div>
{/if}

<ul class="legend">
	{#each tracks as track (track.id)}
		<li>
			<span class="swatch" style={`background: ${trackColor(track.slug)}`}></span>
			{track.title}
			<span class="count tabular">{track.modules.length}</span>
		</li>
	{/each}
</ul>

<style>
	.head {
		max-width: 44rem;
		margin-bottom: 1.6rem;
	}
	.head h1 {
		font-size: clamp(1.7rem, 3.6vw, 2.4rem);
		margin: 0.5rem 0 0.7rem;
	}
	.lede {
		color: var(--steel);
		max-width: 42rem;
	}
	.fallback {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem;
	}
	.ft {
		display: flex;
		justify-content: space-between;
		font-size: 0.9rem;
	}
	.ft span {
		color: var(--steel);
	}
	.legend {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.4rem;
		margin: 1.4rem 0 0;
		padding: 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.swatch {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 3px;
	}
	.count {
		color: var(--hairline-strong);
		font-size: 0.75rem;
	}
</style>
