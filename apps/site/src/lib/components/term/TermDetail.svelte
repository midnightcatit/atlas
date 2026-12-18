<script lang="ts">
	/**
	 * The detail behind a term, shown in the modal from the index and from an
	 * inline [[term]] popover. It shows only what exists: the one-line definition,
	 * the tier chip, the plain explanation, an example, where you meet it, the
	 * related terms, and the used-in backlinks. A term with a page also gets a
	 * "Full page" action that drills to /glossary/<slug>.
	 */
	import type { TermPlace, TermRow } from '$lib/terms';
	import { TIER_LABELS, termHref } from '$lib/terms';
	import type { TermIndex } from '$lib/term-index';

	let {
		row,
		record,
		places,
		index,
	}: {
		row: TermRow;
		record: import('$lib/term-index').TermRecord | null;
		places: TermPlace[];
		index: TermIndex;
	} = $props();

	const related = $derived(
		(record?.related ?? [])
			.map((key) => index.rows.find((r) => r.key === key.trim().toLowerCase()))
			.filter((r): r is TermRow => Boolean(r)),
	);

	const groups: { kind: string; label: string }[] = [
		{ kind: 'module', label: 'Modules' },
		{ kind: 'design', label: 'System designs' },
		{ kind: 'journey', label: 'Journeys' },
		{ kind: 'project', label: 'Build projects' },
	];
	const usedGroups = $derived(
		groups
			.map((g) => ({ ...g, items: places.filter((p) => p.kind === g.kind) }))
			.filter((g) => g.items.length > 0),
	);
</script>

<div class="detail">
	<header class="head">
		<div class="chips">
			<span class="chip tier tier-{row.tier}">{TIER_LABELS[row.tier]}</span>
			{#if row.domain}<span class="chip">{row.domain}</span>{/if}
			{#if row.kind}<span class="chip">{row.kind}</span>{/if}
			{#if row.platform}<span class="chip">{row.platform}</span>{/if}
		</div>
		<h2 id="term-modal-title">{row.term}</h2>
		<p class="definition">{row.definition}</p>
		<p class="meta">
			<span class="tabular">{row.usedIn}</span>
			{row.usedIn === 1 ? 'place uses it' : 'places use it'}
			{#if row.inDegree > 0}
				<span class="dot" aria-hidden="true">·</span>
				<span class="tabular">{row.inDegree}</span>
				{row.inDegree === 1 ? 'other term leans on it' : 'other terms lean on it'}
			{/if}
		</p>
	</header>

	{#if record?.sections.plain}
		<section class="panel">
			<h3>In plain terms</h3>
			<div class="prose">{@html record.sections.plain}</div>
		</section>
	{/if}

	{#if record?.sections.example}
		<section class="panel">
			<h3>A concrete example</h3>
			<div class="prose">{@html record.sections.example}</div>
		</section>
	{/if}

	{#if record?.sections.where}
		<section class="panel">
			<h3>Where you meet it</h3>
			<div class="prose">{@html record.sections.where}</div>
		</section>
	{/if}

	{#if related.length}
		<section class="panel">
			<h3>Related terms</h3>
			<ul class="links">
				{#each related as r (r.key)}
					<li><a href={termHref(r)}>{r.term}</a></li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if usedGroups.length}
		<section class="panel">
			<h3>Used in</h3>
			{#each usedGroups as group (group.kind)}
				<p class="group-label">{group.label}</p>
				<ul class="links">
					{#each group.items as place (place.href)}
						<li><a href={place.href}>{place.title}</a></li>
					{/each}
				</ul>
			{/each}
		</section>
	{:else}
		<section class="panel">
			<h3>Used in</h3>
			<p class="empty">No page on the site names this term yet.</p>
		</section>
	{/if}

	{#if row.hasPage}
		<div class="actions">
			<a class="full" href={termHref(row)}>Full page</a>
		</div>
	{/if}
</div>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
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
	.head h2 {
		font-family: var(--font-display);
		font-size: 1.35rem;
		margin: 0.5rem 0 0.4rem;
	}
	.definition {
		margin: 0;
		font-size: 0.95rem;
		line-height: 1.55;
		color: var(--ink);
	}
	.meta {
		margin: 0.6rem 0 0;
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
	}
	.meta .tabular {
		color: var(--ink);
	}
	.dot {
		padding: 0 0.35rem;
	}
	.panel {
		border-top: 1px solid var(--hairline);
		padding-top: 0.85rem;
	}
	.panel h3 {
		font-family: var(--font-display);
		font-size: 0.95rem;
		margin: 0 0 0.4rem;
	}
	.prose {
		font-size: 0.9rem;
		line-height: 1.6;
		color: var(--ink);
	}
	.group-label {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
		margin: 0.5rem 0 0.25rem;
	}
	.links {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.9rem;
	}
	.links a {
		font-size: 0.88rem;
		color: var(--steel);
	}
	.links a:hover {
		color: var(--signal);
	}
	.empty {
		margin: 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.actions {
		display: flex;
		gap: 0.5rem;
	}
	.full {
		display: inline-block;
		border: 1px solid var(--ink);
		background: var(--ink);
		color: var(--die);
		border-radius: var(--radius);
		padding: 0.4rem 0.9rem;
		font-size: 0.85rem;
	}
	.full:hover {
		background: var(--signal);
		border-color: var(--signal);
		color: var(--substrate);
	}
</style>
