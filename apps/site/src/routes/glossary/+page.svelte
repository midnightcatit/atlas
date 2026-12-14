<script lang="ts">
	import { GLOSSARY } from '$lib/glossary';

	type Entry = { key: string; term: string; definition: string };
	type Group = { letter: string; id: string; items: Entry[] };

	function displayTerm(key: string): string {
		const spaced = key.replace(/-/g, ' ');
		return spaced.charAt(0).toUpperCase() + spaced.slice(1);
	}

	const entries: Entry[] = Object.entries(GLOSSARY)
		.map(([key, definition]) => ({ key, term: displayTerm(key), definition }))
		.sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }));

	const groups: Group[] = (() => {
		const byLetter = new Map<string, Entry[]>();
		for (const entry of entries) {
			const letter = entry.term.charAt(0).toUpperCase();
			const bucket = byLetter.get(letter);
			if (bucket) bucket.push(entry);
			else byLetter.set(letter, [entry]);
		}
		return [...byLetter.entries()]
			.sort((a, b) => a[0].localeCompare(b[0], 'en'))
			.map(([letter, items]) => ({ letter, id: letter.toLowerCase(), items }));
	})();

	const total = entries.length;

	let filter = $state('');
	const query = $derived(filter.trim().toLowerCase());
	const filtering = $derived(filter.trim().length > 0);

	const shown = $derived.by(() => {
		if (!query) return groups;
		return groups
			.map((g) => ({
				letter: g.letter,
				id: g.id,
				items: g.items.filter(
					(e) => e.term.toLowerCase().includes(query) || e.definition.toLowerCase().includes(query)
				)
			}))
			.filter((g) => g.items.length > 0);
	});

	const shownCount = $derived(shown.reduce((n, g) => n + g.items.length, 0));
</script>

<svelte:head>
	<title>Glossary · metal to market</title>
	<meta
		name="description"
		content="Every term the site defines, in one place, grouped by letter and searchable."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Reference</p>
	<h1>Glossary</h1>
	<p class="lede">
		Every term the site defines, {total} of them, in one place. Hover any term in the lessons for the
		same definition, or scan the list here.
	</p>
</header>

<div class="module-grid">
	<nav class="outline" aria-label="Jump to a letter">
		<p class="eyebrow">Letters</p>
		<ul class="letter-nav">
			{#each groups as g (g.letter)}
				<li><a href={`#${g.id}`}>{g.letter}</a></li>
			{/each}
		</ul>
	</nav>

	<div class="prose">
		<div class="filter">
			<label for="glossary-filter">Filter terms</label>
			<input
				id="glossary-filter"
				type="search"
				placeholder="Type a term or a word in a definition"
				autocomplete="off"
				spellcheck="false"
				bind:value={filter}
			/>
		</div>

		<p class="count" role="status" aria-live="polite">
			{#if filtering}
				{shownCount} of {total} terms
			{:else}
				{total} terms
			{/if}
		</p>

		{#each shown as g (g.id)}
			<section class="group">
				<h2 id={g.id}>{g.letter}</h2>
				<dl class="terms">
					{#each g.items as e (e.key)}
						<div class="entry">
							<dt>{e.term}</dt>
							<dd>{e.definition}</dd>
						</div>
					{/each}
				</dl>
			</section>
		{/each}

		{#if filtering && shownCount === 0}
			<p class="empty">No terms match "{filter.trim()}".</p>
		{/if}
	</div>

	<aside class="rail">
		<div class="rail-block">
			<p class="eyebrow">This list</p>
			<p class="rail-count">{total}</p>
			<p class="rail-note">
				Plain definitions for the jargon the lessons use, each one a short sentence.
			</p>
		</div>
	</aside>
</div>

<style>
	.head {
		margin-bottom: 2.2rem;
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

	.module-grid .outline .letter-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.1rem;
		font-family: var(--font-data);
	}
	.module-grid .outline .letter-nav a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.5rem;
		padding: 0.15rem 0.25rem;
		border-radius: 4px;
		font-family: var(--font-data);
		font-size: var(--t-0);
		line-height: 1;
		color: var(--steel);
	}
	.module-grid .outline .letter-nav a:hover {
		color: var(--signal);
		background: var(--sunken);
	}

	.filter {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	.filter label {
		font-family: var(--font-data);
		font-size: var(--t-0);
		color: var(--steel);
	}
	.filter input {
		width: 100%;
		max-width: 26rem;
		font-family: var(--font-data);
		font-size: var(--t-1);
		color: var(--ink);
		background: var(--die);
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		padding: 0.5rem 0.7rem;
	}
	.filter input:focus {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
		border-color: var(--signal);
	}

	.count {
		font-family: var(--font-data);
		font-size: var(--t-0);
		color: var(--steel);
	}

	.group h2 {
		font-family: var(--font-display);
		font-size: var(--t-4);
		scroll-margin-top: 5rem;
	}
	.terms {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.entry {
		display: grid;
		grid-template-columns: minmax(10rem, 14rem) minmax(0, 1fr);
		column-gap: 1.25rem;
		align-items: baseline;
	}
	.terms dt {
		font-size: var(--t-0);
		font-weight: 600;
		line-height: 1.4;
		color: var(--ink);
	}
	.terms dd {
		margin: 0;
		font-size: var(--t-0);
		line-height: 1.4;
		color: var(--steel);
	}

	.empty {
		font-size: var(--t-1);
		color: var(--steel);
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
	.rail-count {
		font-family: var(--font-data);
		font-size: var(--t-5);
		line-height: 1;
		color: var(--ink);
		margin: 0;
	}
	.rail-note {
		font-size: var(--t-0);
		color: var(--steel);
		margin: 0.5rem 0 0;
	}

	@media (max-width: 640px) {
		.entry {
			grid-template-columns: 1fr;
			row-gap: 0.1rem;
		}
	}
</style>
