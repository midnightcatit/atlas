<script lang="ts">
	/**
	 * A term page: the full entry for a term that earns one, rendered from
	 * content/terms/<slug>.md through the same markdown pipeline a module uses.
	 * The shape follows the tier: a deep term carries every panel, a working term
	 * the shorter set, and both render exactly what the record holds.
	 */
	import { TIER_LABELS } from '$lib/terms';
	import { redactGatedLinks } from '$lib/gated';
	import { session } from '$lib/session.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const row = $derived(data.row);
	const record = $derived(data.record);
</script>

<svelte:head>
	<title>{row.term} · metal to market</title>
	<meta name="description" content={row.definition} />
</svelte:head>

<article class="term-page">
	<a class="crumb" href="/glossary">← Glossary</a>

	<header class="head">
		<p class="eyebrow">Term</p>
		<h1>{row.term}</h1>
		<p class="lede">{row.definition}</p>
		<div class="badges">
			<span class="chip tier tier-{row.tier}">{TIER_LABELS[row.tier]}</span>
			{#if row.domain}<span class="chip">{row.domain}</span>{/if}
			{#if row.kind}<span class="chip">{row.kind}</span>{/if}
			{#if row.platform}<span class="chip">{row.platform}</span>{/if}
		</div>
	</header>

	<div class="module-grid">
		<div class="body">
			{#each record.panels as panel (panel.id)}
				<section class="panel">
					{#if panel.title}<h2 id={panel.id}>{panel.title}</h2>{/if}
					<div class="prose">{@html redactGatedLinks(panel.html, session)}</div>
				</section>
			{/each}
		</div>

		<aside class="rail">
			{#if data.related.length}
				<div class="rail-block">
					<p class="eyebrow">Related terms</p>
					<ul class="links">
						{#each data.related as r (r.key)}
							<li>
								<a
									href={r.hasPage
										? `/glossary/${r.slug}`
										: `/glossary#${r.term.charAt(0).toLowerCase()}`}>{r.term}</a
								>
							</li>
						{/each}
					</ul>
				</div>
			{/if}

			{#if data.places.length}
				<div class="rail-block">
					<p class="eyebrow">Used in</p>
					<ul class="links">
						{#each data.places as place (place.href)}
							<li><a href={place.href}>{place.title}</a></li>
						{/each}
					</ul>
				</div>
			{/if}

			{#if record.references.length}
				<div class="rail-block">
					<p class="eyebrow">References</p>
					<ol class="refs">
						{#each record.references as ref, i (i)}
							<li>{ref}</li>
						{/each}
					</ol>
				</div>
			{/if}
		</aside>
	</div>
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
		border-bottom: 2px solid var(--clock);
		padding-bottom: 1.3rem;
	}
	.head h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.4rem 0 0.6rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-3);
		line-height: 1.5;
		max-width: 44rem;
		margin: 0;
	}
	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 1rem;
	}
	.chip {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.1rem 0.55rem;
	}
	.chip.tier {
		border-color: color-mix(in oklab, var(--clock) 45%, var(--hairline-strong));
		color: color-mix(in oklab, var(--clock) 60%, var(--ink));
	}
	.chip.tier-stub {
		border-color: var(--hairline);
		color: var(--steel);
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 1.6rem;
		max-width: var(--measure);
	}
	.panel h2 {
		font-size: 1.3rem;
		margin: 0 0 0.6rem;
	}
	.prose {
		font-size: 0.98rem;
		line-height: 1.7;
		color: var(--ink);
	}
	.rail-block {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1rem;
	}
	.rail-block + .rail-block {
		margin-top: 1rem;
	}
	.rail-block .eyebrow {
		display: block;
		margin-bottom: 0.55rem;
	}
	.links {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.88rem;
	}
	.links a {
		color: var(--steel);
	}
	.links a:hover {
		color: var(--signal);
	}
	.refs {
		margin: 0;
		padding-left: 1.2rem;
		color: var(--steel);
		font-size: 0.82rem;
	}
	.refs li + li {
		margin-top: 0.35rem;
	}
</style>
