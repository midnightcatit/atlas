<script lang="ts">
	/**
	 * The glossary index: every term in one place, with a sticky bar that holds the
	 * alphabet, the search box, and the facet row, and a list grouped by letter or
	 * by domain. Each row opens the term's detail in a modal; a term with a page
	 * also offers a link to it.
	 */
	import { page } from '$app/state';
	import TermModal from '$lib/components/term/TermModal.svelte';
	import { termIndex } from '$lib/term-index';
	import {
		applyTermFilters,
		emptyTermState,
		termActiveCount,
		termFacetValues,
		termHref,
		TIER_LABELS,
		TERM_FACETS,
		type TermFacet,
		type TermRow,
		type TermState,
	} from '$lib/terms';

	const index = termIndex();
	const rows = index.rows;
	const total = rows.length;

	const facetLabels: Record<TermFacet, string> = {
		tier: 'Tier',
		domain: 'Domain',
		platform: 'Technology',
		kind: 'Kind',
	};

	let filters = $state<TermState>(emptyTermState());
	let grouping = $state<'letter' | 'domain'>('letter');
	let open = $state<{ row: TermRow } | null>(null);

	// The header search lands here with ?q=. Read it once on the client; typing in
	// the box owns the value from then on and never rewrites the URL.
	$effect(() => {
		const q = page.url.searchParams.get('q') ?? '';
		if (q) filters.q = q;
	});

	const filtered = $derived(applyTermFilters(rows, filters));
	const shownCount = $derived(filtered.length);
	const activeCount = $derived(termActiveCount(filters));

	// The facets that actually carry values, so an empty facet never shows.
	const activeFacets = $derived(
		TERM_FACETS.filter((f) => termFacetValues(rows, filters, f).length > 0),
	);

	function facetSlug(value: string): string {
		return value
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
	}

	interface Group {
		key: string;
		label: string;
		id: string;
		items: TermRow[];
	}
	const groups = $derived.by<Group[]>(() => {
		const map = new Map<string, Group>();
		for (const row of filtered) {
			const label =
				grouping === 'letter' ? row.term.charAt(0).toUpperCase() : (row.domain ?? 'Unfiled');
			// The letter grouping keeps the plain letter as its id, so the atlas's
			// `/glossary#<letter>` anchors still land.
			const id = grouping === 'letter' ? label.toLowerCase() : `domain-${facetSlug(label)}`;
			const g = map.get(id) ?? { key: id, label, id, items: [] };
			g.items.push(row);
			map.set(id, g);
		}
		return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'en'));
	});

	const letters = $derived(
		grouping === 'letter' ? groups.map((g) => ({ label: g.label, id: g.id })) : [],
	);

	function toggle(facet: TermFacet, value: string) {
		const selected = filters[facet];
		filters[facet] = selected.includes(value)
			? selected.filter((v) => v !== value)
			: [...selected, value];
	}
	function clearAll() {
		filters = emptyTermState();
	}

	let searchEl = $state<HTMLInputElement | null>(null);
	function onKey(e: KeyboardEvent) {
		if (e.key !== '/') return;
		const el = e.target as HTMLElement | null;
		const tag = el?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || el?.isContentEditable) return;
		e.preventDefault();
		searchEl?.focus();
	}
</script>

<svelte:window onkeydown={onKey} />

<svelte:head>
	<title>Glossary · metal to market</title>
	<meta
		name="description"
		content="Every term the site defines, in one place, filterable by tier, domain, technology and kind, with the full entry for the terms that have one."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Reference</p>
	<h1>Glossary</h1>
	<p class="lede">
		Every term the site defines, {total} of them, in one place. Open any row for the short entry, or the
		full page where one exists. The same definition is the dotted popover in the lessons.
	</p>
</header>

<div class="bar">
	<div class="bar-row bar-top">
		<div class="search">
			<label class="sr-only" for="glossary-search">Search terms</label>
			<input
				id="glossary-search"
				bind:this={searchEl}
				type="search"
				placeholder="Search a term or a word in its definition"
				autocomplete="off"
				spellcheck="false"
				bind:value={filters.q}
			/>
			<kbd class="hint" aria-hidden="true">/</kbd>
		</div>
		<div class="grouping" role="group" aria-label="Group the list by">
			<button
				type="button"
				class:active={grouping === 'letter'}
				aria-pressed={grouping === 'letter'}
				onclick={() => (grouping = 'letter')}>By letter</button
			>
			<button
				type="button"
				class:active={grouping === 'domain'}
				aria-pressed={grouping === 'domain'}
				onclick={() => (grouping = 'domain')}>By domain</button
			>
		</div>
	</div>

	{#if letters.length}
		<nav class="bar-row alphabet" aria-label="Jump to a letter">
			{#each letters as l (l.id)}
				<a href={`#${l.id}`}>{l.label}</a>
			{/each}
		</nav>
	{/if}

	<div class="bar-row facets">
		{#each activeFacets as facet (facet)}
			<fieldset class="facet">
				<legend>{facetLabels[facet]}</legend>
				<ul class="values">
					{#each termFacetValues(rows, filters, facet) as item (item.value)}
						<li>
							<label class="value" class:zero={item.count === 0}>
								<input
									type="checkbox"
									checked={filters[facet].includes(item.value)}
									onchange={() => toggle(facet, item.value)}
								/>
								<span class="value-name">
									{facet === 'tier' ? TIER_LABELS[item.value as TermRow['tier']] : item.value}
								</span>
								<span class="value-count tabular">{item.count}</span>
							</label>
						</li>
					{/each}
				</ul>
			</fieldset>
		{/each}
		{#if activeCount > 0}
			<button type="button" class="clear" onclick={clearAll}>Clear all</button>
		{/if}
	</div>
</div>

<p class="count tabular" role="status" aria-live="polite">
	{#if activeCount > 0}
		{shownCount} of {total} terms
	{:else}
		{total} terms
	{/if}
</p>

{#if shownCount === 0}
	<p class="empty">No term matches these filters. Clear one to widen the set.</p>
{:else}
	{#each groups as g (g.id)}
		<section class="group">
			<h2 id={g.id}>{g.label}</h2>
			<ul class="rows">
				{#each g.items as row (row.key)}
					<li class="row">
						<button type="button" class="row-main" onclick={() => (open = { row })}>
							<span class="row-head">
								<span class="row-term">{row.term}</span>
								<span class="chip tier tier-{row.tier}">{TIER_LABELS[row.tier]}</span>
							</span>
							<span class="row-def">{row.definition}</span>
							<span class="row-meta">
								{#if row.domain}<span class="chip">{row.domain}</span>{/if}
								<span class="uses tabular">
									used in {row.usedIn}
									{row.usedIn === 1 ? 'place' : 'places'}
								</span>
							</span>
						</button>
						{#if row.hasPage}
							<a class="row-page" href={termHref(row)}>Full page</a>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
{/if}

{#if open}
	<TermModal
		row={open.row}
		record={index.records[open.row.key] ?? null}
		places={index.places.get(open.row.key) ?? []}
		{index}
		onClose={() => (open = null)}
	/>
{/if}

<style>
	.head {
		margin-bottom: 1.4rem;
	}
	.head h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.5rem 0 0.8rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-3);
		line-height: 1.5;
		max-width: 44rem;
	}

	/* The sticky bar: the alphabet, the search, and the facets, held while the
	   list scrolls under it. It sits below the layout's phone topbar. */
	.bar {
		position: sticky;
		top: 0;
		z-index: 20;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.7rem 0;
		margin-bottom: 0.6rem;
		background: var(--substrate);
		border-bottom: 1px solid var(--hairline);
	}
	.bar-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.bar-top {
		justify-content: space-between;
	}
	.search {
		position: relative;
		flex: 1 1 18rem;
		max-width: 28rem;
	}
	.search input {
		width: 100%;
		padding: 0.45rem 2rem 0.45rem 0.7rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.92rem;
	}
	.search input:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
	}
	.hint {
		position: absolute;
		right: 0.5rem;
		top: 50%;
		transform: translateY(-50%);
		font-family: var(--font-data);
		font-size: 0.7rem;
		color: var(--steel);
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0 0.3rem;
		pointer-events: none;
	}

	.grouping {
		display: inline-flex;
		gap: 2px;
		padding: 2px;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
	}
	.grouping button {
		border: 0;
		background: transparent;
		border-radius: 999px;
		padding: 0.25rem 0.8rem;
		font-family: var(--font-data);
		font-size: 0.76rem;
		color: var(--steel);
		cursor: pointer;
	}
	.grouping button.active {
		background: var(--ink);
		color: var(--substrate);
	}

	.alphabet {
		gap: 0.15rem;
		font-family: var(--font-data);
	}
	.alphabet a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.45rem;
		padding: 0.12rem 0.2rem;
		border-radius: 4px;
		font-size: var(--t-0);
		line-height: 1;
		color: var(--steel);
	}
	.alphabet a:hover {
		color: var(--signal);
		background: var(--sunken);
	}

	.facets {
		align-items: flex-start;
		gap: 1.1rem;
	}
	.facet {
		border: 0;
		margin: 0;
		padding: 0;
		min-width: 0;
	}
	.facet legend {
		font-family: var(--font-data);
		font-size: 0.68rem;
		font-weight: 500;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--steel);
		padding: 0 0 0.25rem;
	}
	.values {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.15rem 0.7rem;
	}
	.value {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.1rem 0.25rem;
		border-radius: 6px;
		cursor: pointer;
		font-size: 0.8rem;
	}
	.value:hover {
		background: var(--sunken);
	}
	.value input {
		flex: none;
		width: 0.9rem;
		height: 0.9rem;
		accent-color: var(--signal);
	}
	.value-name {
		color: var(--ink);
		white-space: nowrap;
	}
	.value-count {
		color: var(--steel);
		font-size: 0.72rem;
	}
	.value.zero .value-name,
	.value.zero .value-count {
		opacity: 0.55;
	}
	.clear {
		align-self: flex-end;
		border: 0;
		background: transparent;
		padding: 0.2rem 0;
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--signal);
		cursor: pointer;
	}
	.clear:hover {
		text-decoration: underline;
	}

	.count {
		margin: 0 0 0.8rem;
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--steel);
	}
	.empty {
		font-size: 0.95rem;
		color: var(--steel);
	}

	.group h2 {
		font-family: var(--font-display);
		font-size: var(--t-4);
		margin: 1.4rem 0 0.6rem;
		scroll-margin-top: 12rem;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.row {
		display: flex;
		align-items: stretch;
		gap: 0.4rem;
	}
	.row-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		text-align: left;
		border: 1px solid var(--hairline);
		border-left: 3px solid transparent;
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.5rem 0.7rem;
		font: inherit;
		cursor: pointer;
	}
	.row-main:hover {
		border-color: var(--hairline-strong);
		border-left-color: var(--signal);
	}
	.row-head {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}
	.row-term {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 0.95rem;
		color: var(--ink);
	}
	.chip {
		font-family: var(--font-data);
		font-size: 0.64rem;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--steel);
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.05rem 0.5rem;
	}
	.chip.tier {
		border-color: color-mix(in oklab, var(--clock) 45%, var(--hairline-strong));
		color: color-mix(in oklab, var(--clock) 60%, var(--ink));
	}
	.chip.tier-stub {
		border-color: var(--hairline);
		color: var(--steel);
	}
	.row-def {
		font-size: 0.84rem;
		line-height: 1.4;
		color: var(--steel);
	}
	.row-meta {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.uses {
		font-size: 0.72rem;
		color: var(--steel);
	}
	.row-page {
		display: inline-flex;
		align-items: center;
		padding: 0 0.7rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		font-size: 0.78rem;
		color: var(--steel);
		white-space: nowrap;
	}
	.row-page:hover {
		color: var(--signal);
		border-color: var(--signal);
	}

	@media (max-width: 860px) {
		.bar {
			top: 2.9rem;
		}
	}
</style>
