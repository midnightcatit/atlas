<script lang="ts">
	import { onMount } from 'svelte';
	import { neighbours } from '@m2m/curriculum';
	import SignalStrip from '$lib/components/SignalStrip.svelte';
	import type { Component } from 'svelte';
	import FullAdderExplorer from '$lib/components/viz/FullAdderExplorer.svelte';
	import KarnaughMap from '$lib/components/viz/KarnaughMap.svelte';
	import SequentialTiming from '$lib/components/viz/SequentialTiming.svelte';
	import { renderMermaid } from '$lib/mermaid';
	import { trackColor } from '$lib/tokens';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const mod = $derived(data.module);
	const nav = $derived(neighbours(mod.id));
	const hue = $derived(trackColor(mod.track.slug));
	const meta = $derived(data.meta);

	/** The interactive chart for a module, keyed by id. Only some modules have one. */
	const VIZ: Record<string, Component> = {
		'00': FullAdderExplorer,
		'01': KarnaughMap,
		'02': SequentialTiming,
	};
	const viz = $derived(VIZ[mod.id] ?? null);

	const langLabel: Record<string, string> = {
		c: 'C',
		cpp: 'C++',
		rust: 'Rust',
		python: 'Python',
	};

	// Diagrams load and draw on the client only; the zoom viewer picks them up.
	onMount(() => {
		void renderMermaid();
	});
</script>

<svelte:head>
	<title>{mod.title} · metal to market</title>
	<meta name="description" content={mod.summary} />
</svelte:head>

<article class="module" style={`--track: ${hue}`}>
	<a class="crumb" href="/">← Curriculum</a>

	<header class="head">
		<p class="eyebrow">Track {mod.track.index} · {mod.track.title}</p>
		<div class="title-row">
			<span class="wave">
				<SignalStrip value={Number(mod.id)} bits={8} cell={12} height={24} color="var(--track)" />
			</span>
			<h1>{mod.title}</h1>
		</div>
		<p class="summary">{mod.summary}</p>

		<div class="meta">
			<span class="mod-id tabular">Module {mod.id}</span>
			<span class="dot">·</span>
			<span>{mod.status === 'built' ? 'Built' : 'Planned'}</span>
			{#if meta?.last_reviewed}
				<span class="dot">·</span>
				<span>Last reviewed <span class="tabular">{meta.last_reviewed}</span></span>
			{/if}
			{#if mod.languages.length}
				<span class="dot">·</span>
				<span class="langs">{mod.languages.map((l) => langLabel[l] ?? l).join(', ')}</span>
			{/if}
		</div>
	</header>

	<aside class="lens">
		<p class="eyebrow">Where this bites, quant lens</p>
		<p>{mod.quantLens}</p>
	</aside>

	{#if data.html}
		<div class="prose">
			{@html data.html}
		</div>
	{:else}
		<div class="empty card">
			<p class="eyebrow">Planned</p>
			<p>
				This module is on the spine but not written yet. The deep dive, the lab, and the chart land
				here next. Start at
				<a href="/foundations/bits-and-gates">00, bits and gates</a>.
			</p>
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

	{#if viz}
		{@const Viz = viz}
		<section class="viz">
			<Viz />
			{#if mod.languages.length}
				<p class="viz-note">
					The lab for this module lives in <code>labs/{mod.id}-{mod.slug}/</code>.
				</p>
			{/if}
		</section>
	{/if}

	<nav class="pager" aria-label="Module">
		{#if nav.prev}
			<a class="prev" href={`/${nav.prev.track.slug}/${nav.prev.slug}`}>
				<span class="eyebrow">← {nav.prev.id}</span>
				<span>{nav.prev.title.split(':')[0]}</span>
			</a>
		{:else}
			<span></span>
		{/if}
		{#if nav.next}
			<a class="next" href={`/${nav.next.track.slug}/${nav.next.slug}`}>
				<span class="eyebrow">{nav.next.id} →</span>
				<span>{nav.next.title.split(':')[0]}</span>
			</a>
		{/if}
	</nav>
</article>

<style>
	.module {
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
		border-bottom: 2px solid var(--track);
		padding-bottom: 1.3rem;
	}
	.title-row {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin: 0.5rem 0 0.8rem;
		flex-wrap: wrap;
	}
	.wave {
		flex: none;
	}
	.head h1 {
		font-size: clamp(1.5rem, 3vw, 2.1rem);
	}
	.summary {
		color: var(--steel);
		font-size: 1.05rem;
		max-width: 46rem;
	}
	.meta {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		margin-top: 0.9rem;
		font-size: 0.84rem;
		color: var(--steel);
		flex-wrap: wrap;
	}
	.mod-id {
		color: var(--copper);
	}
	.langs {
		font-family: var(--font-data);
	}
	.dot {
		color: var(--hairline-strong);
	}
	.lens {
		background: var(--wash);
		border-left: 2px solid var(--track);
		border-radius: 0 var(--radius) var(--radius) 0;
		padding: 0.8rem 1rem;
		margin-bottom: 2rem;
	}
	.lens p {
		margin: 0.2rem 0 0;
		font-size: 0.92rem;
	}
	.empty {
		padding: 1.2rem 1.3rem;
	}
	.empty a {
		color: var(--signal);
		text-decoration: underline;
	}
	.refs {
		margin-top: 2.5rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
	}
	.refs ol {
		margin: 0.6rem 0 0;
		padding-left: 1.2rem;
		color: var(--steel);
		font-size: 0.9rem;
	}
	.refs li + li {
		margin-top: 0.3rem;
	}
	.viz {
		margin: 2.5rem 0;
	}
	.viz-note {
		margin-top: 0.8rem;
		font-size: 0.84rem;
		color: var(--steel);
	}
	.viz-note code {
		font-family: var(--font-data);
		background: var(--sunken);
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0.05em 0.35em;
	}
	.pager {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 3rem;
		padding-top: 1.4rem;
		border-top: 1px solid var(--hairline);
	}
	.pager a {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		max-width: 45%;
	}
	.pager .next {
		text-align: right;
		margin-left: auto;
	}
	.pager a:hover span:last-child {
		color: var(--signal);
	}
</style>
