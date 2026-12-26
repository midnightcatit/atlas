<script lang="ts">
	import { page } from '$app/state';
	import { atlasGroups, countEntries } from '$lib/atlas';
	import { searchSite } from '$lib/search';
	import { session } from '$lib/session.svelte';

	// Rebuilt from the session, so the rows and the filter behind them hold only
	// what the reader may open.
	const groups = $derived(atlasGroups(session));
	const total = $derived(countEntries(groups));

	const kindCounts = $derived([
		{
			label: 'Modules',
			n: groups.reduce((n, g) => n + (g.id.startsWith('track-') ? g.entries.length : 0), 0),
		},
		{ label: 'Glossary terms', n: groups.find((g) => g.id === 'glossary')?.entries.length ?? 0 },
		{ label: 'Journeys', n: groups.find((g) => g.id === 'journeys')?.entries.length ?? 0 },
		{
			label: 'System designs',
			n: groups.reduce((n, g) => n + (g.id.startsWith('designs-') ? g.entries.length : 0), 0),
		},
		{ label: 'Projects', n: groups.find((g) => g.id === 'projects')?.entries.length ?? 0 },
	]);

	// The header search lands here with ?q=. The URL is the only thing that can
	// change behind this page, so read it here and let the box own it afterwards:
	// typing in the box never rewrites the URL, so the two never fight.
	let q = $state('');
	$effect(() => {
		q = page.url.searchParams.get('q') ?? '';
	});

	const needle = $derived(q.trim().toLowerCase());
	const filtering = $derived(needle.length > 0);
	const shown = $derived(
		filtering
			? groups
					.map((g) => ({
						...g,
						entries: g.entries.filter((e) =>
							`${e.title} ${e.text} ${e.search ?? ''}`.toLowerCase().includes(needle),
						),
					}))
					.filter((g) => g.entries.length > 0)
			: groups,
	);
	const shownCount = $derived(shown.reduce((n, g) => n + g.entries.length, 0));

	// The deep-dive prose behind the named rows: the module, design, journey, and
	// project bodies. A hit whose page is already a named row drops, so a module
	// that matched by name is not also listed as a body match.
	const contentHits = $derived.by(() => {
		if (!filtering) return [];
		const named = new Set(shown.flatMap((g) => g.entries.map((e) => e.href)));
		return searchSite(q).filter((h) => !named.has(h.href.split('#')[0] ?? ''));
	});
	// A query like "the" can reach every document, so show the strongest slice and
	// say how many there are.
	const CONTENT_LIMIT = 30;
	const contentShown = $derived(contentHits.slice(0, CONTENT_LIMIT));
</script>

<svelte:head>
	<title>The atlas · metal to market</title>
	<meta
		name="description"
		content="Every module, glossary term, journey, system design, and project on the site, one line each, with a filter that also searches the deep-dive prose behind them."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Atlas</p>
	<h1>Everything on the site, one list</h1>
	<p class="lede">
		Every module, glossary term, journey, system design, and project, grouped the way the site is
		organized and linked. Filter it when you half remember a word. The filter reaches the deep-dive
		prose too, so a phrase you remember from a module body finds the module.
	</p>
</header>

<div class="module-grid">
	<nav class="outline" aria-label="Jump to a section">
		<p class="eyebrow">Sections</p>
		<ul>
			{#if contentShown.length}
				<li><a href="#content-matches">In the deep dives</a></li>
			{/if}
			{#each shown as g (g.id)}
				<li><a href={`#${g.id}`}>{g.title}</a></li>
			{/each}
		</ul>
	</nav>

	<div class="prose atlas-body">
		<div class="filter">
			<label class="eyebrow" for="atlas-filter">Filter</label>
			<input
				id="atlas-filter"
				type="search"
				bind:value={q}
				placeholder="Try cache, region, p99"
				autocomplete="off"
				spellcheck="false"
			/>
			<p class="count tabular" role="status" aria-live="polite">
				{filtering
					? `${shownCount} named · ${contentHits.length} in the deep dives`
					: `${total} entries`}
			</p>
		</div>

		{#if contentShown.length}
			<section id="content-matches">
				<h2>In the deep dives</h2>
				<ul>
					{#each contentShown as h (`${h.href}`)}
						<li>
							<a href={h.href}>
								<span class="etitle"
									>{h.title}{#if h.id}
										<span class="eid tabular">{h.id}</span>{/if}</span
								>
								<span class="etext">
									<span class="echip">{h.kind}</span>
									{#if h.matches.length}matches in {h.matches.join(' · ')}{/if}
								</span>
							</a>
						</li>
					{/each}
				</ul>
				{#if contentHits.length > contentShown.length}
					<p class="count">
						Showing the {contentShown.length} strongest of {contentHits.length} body matches.
					</p>
				{/if}
			</section>
		{/if}

		{#each shown as g (g.id)}
			<section id={g.id}>
				<h2>{g.title}</h2>
				<ul>
					{#each g.entries as e, i (g.id + '-' + i)}
						<li>
							<a href={e.href}>
								<span class="etitle">{e.title}</span>
								<span class="etext">{e.text}</span>
								{#if e.extra}
									<span class="extra">{e.extra}</span>
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/each}

		{#if shown.length === 0 && contentHits.length === 0}
			<p class="empty">
				Nothing matches "{q.trim()}". Try a shorter piece of the word, or browse a section from the
				list.
			</p>
		{/if}
	</div>

	<aside class="rail">
		<div class="rail-block">
			<p class="eyebrow">At a glance</p>
			<dl>
				{#each kindCounts as k (k.label)}
					<div>
						<dt>{k.label}</dt>
						<dd class="tabular">{k.n}</dd>
					</div>
				{/each}
			</dl>
		</div>
	</aside>
</div>

<style>
	.head {
		margin-bottom: 2rem;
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

	.filter {
		margin-bottom: 1.6rem;
	}
	.filter label {
		display: block;
		margin-bottom: 0.4rem;
	}
	.filter input {
		width: 100%;
		max-width: 26rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.95rem;
	}
	.filter input:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
	}
	.count {
		margin: 0.4rem 0 0;
		font-size: 0.8rem;
		color: var(--steel);
	}

	section h2 {
		font-size: var(--t-4);
		margin-top: 0;
	}
	section ul {
		list-style: none;
		margin: 0.7rem 0 0;
		padding: 0;
	}
	section a {
		display: grid;
		grid-template-columns: 15rem 1fr;
		gap: 0.1rem 1.1rem;
		align-items: baseline;
		padding: 0.3rem 0.45rem;
		border-radius: 6px;
		/* An index of 884 rows reads better without the prose underline; the hover
		   fill is the affordance here. */
		text-decoration: none;
	}
	section a:hover .etitle {
		color: var(--signal);
	}
	section a:hover {
		background: var(--sunken);
	}
	.etitle {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 0.9rem;
		color: var(--ink);
	}
	.etext {
		color: var(--steel);
		font-size: 0.86rem;
		line-height: 1.5;
	}
	/* The kind of a deep-dive hit, and a module's id: both are labels, so they read
	   in the data face and stay out of the prose. */
	.echip {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--copper);
		margin-right: 0.5rem;
	}
	.eid {
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--copper);
	}
	.extra {
		grid-column: 2;
		font-family: var(--font-data);
		font-size: 0.72rem;
		line-height: 1.4;
		color: var(--steel);
	}
	.empty {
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
	.rail-block dl {
		margin: 0;
		display: grid;
		gap: 0.45rem;
	}
	.rail-block dl > div {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		font-size: 0.85rem;
	}
	.rail-block dt {
		color: var(--steel);
	}
	.rail-block dd {
		margin: 0;
		color: var(--ink);
	}

	@media (max-width: 1080px) {
		section a {
			grid-template-columns: 1fr;
		}
		.extra {
			grid-column: 1 / -1;
		}
	}
</style>
