<script lang="ts">
	/**
	 * The browse workspace: three modes over one catalogue, sharing one query
	 * string. A facet rail, a list that scrolls in its own pane, and a main pane.
	 * The page itself does not scroll on desktop; only the panes do.
	 */
	import { page } from '$app/state';
	import { pushState, replaceState } from '$app/navigation';
	import { browser } from '$app/environment';
	import { tick } from 'svelte';
	import { designs, findDesign } from '@m2m/curriculum';
	import type { DesignPanel } from '$lib/design';
	import FacetRail from '$lib/components/browse/FacetRail.svelte';
	import ListPane from '$lib/components/browse/ListPane.svelte';
	import DetailPane from '$lib/components/browse/DetailPane.svelte';
	import GraphMode from '$lib/components/browse/GraphMode.svelte';
	import ModeSwitcher from '$lib/components/browse/ModeSwitcher.svelte';
	import KeyLegend from '$lib/components/browse/KeyLegend.svelte';
	import {
		activeFilterCount,
		activePreset,
		applyFilters,
		buildQuery,
		parseState,
		sortRows,
	} from '$lib/components/browse/filter';
	import {
		emptyState,
		type BrowseState,
		type FacetKey,
		type Mode,
		type Preset,
	} from '$lib/components/browse/types';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	/**
	 * The URL is the source of truth for the workspace. The state seeds from the
	 * query on the client (the prerendered HTML has none) and re-syncs whenever the
	 * URL changes, which is what makes Back and a copied link both work.
	 */
	let browse = $state<BrowseState>(emptyState());
	$effect(() => {
		const url = page.url;
		if (!browser) return;
		browse = parseState(url.searchParams);
	});
	const filtered = $derived(sortRows(applyFilters(data.rows, browse), browse));
	const total = $derived(data.rows.length);
	const preset = $derived(activePreset(browse));
	const filterCount = $derived(activeFilterCount(browse));

	const selectedDesign = $derived(browse.item ? (findDesign(browse.item) ?? null) : null);
	// The spine panels are read only for the selected design. The design module is
	// imported on first selection, and its glob is lazy per design, so selecting a
	// design fetches that one design's body rather than every markdown file the
	// site carries. `panels` stays undefined while the load resolves, then the
	// panels (or null when the design has none yet).
	let panels = $state<DesignPanel[] | null | undefined>(undefined);
	let content: Promise<typeof import('$lib/design')> | null = null;
	$effect(() => {
		const design = selectedDesign;
		panels = undefined;
		if (!design) return;
		let live = true;
		(content ??= import('$lib/design')).then(async (m) => {
			const loaded = await m.loadDesignPanels(design.slug);
			if (live) panels = loaded ?? null;
		});
		return () => {
			live = false;
		};
	});
	const usedBy = $derived(
		selectedDesign ? designs.filter((d) => d.components.includes(selectedDesign.slug)) : [],
	);

	type ListHandle = {
		focusSearch(): void;
		focusRowAt(i: number): void;
		focusList(): void;
		listHasFocus(): boolean;
	};
	type FacetHandle = { focusFirst(): void };
	let list = $state<ListHandle | null>(null);
	let facets = $state<FacetHandle | null>(null);

	let activeIndex = $state(0);
	let legendOpen = $state(false);
	let filtersOpen = $state(false);

	// Clamp the roving index when the filtered set shrinks.
	$effect(() => {
		if (activeIndex > filtered.length - 1) activeIndex = Math.max(0, filtered.length - 1);
	});
	// Follow the selected item with the roving focus, so a deep link lands on it.
	$effect(() => {
		if (!browse.item) return;
		const i = filtered.findIndex((r) => r.slug === browse.item);
		if (i >= 0) activeIndex = i;
	});

	// Width drives the pane layout: three panes at 1200, two above 900, one below.
	let width = $state(1280);
	$effect(() => {
		const read = () => (width = window.innerWidth);
		read();
		window.addEventListener('resize', read);
		return () => window.removeEventListener('resize', read);
	});
	const isWide = $derived(width >= 1200);
	const isNarrow = $derived(width < 900);

	// The facet rail moves from a static column to a tray as the screen narrows.
	$effect(() => {
		if (isWide) filtersOpen = false;
	});

	function go(next: BrowseState, push: boolean) {
		browse = next;
		const url = new URL(page.url);
		url.search = buildQuery(next);
		if (push) pushState(url, {});
		else replaceState(url, {});
	}

	function toggleFacet(facet: FacetKey, value: string) {
		const selected = browse[facet];
		const next = selected.includes(value)
			? selected.filter((v) => v !== value)
			: [...selected, value];
		go({ ...browse, [facet]: next }, false);
	}
	function setPreset(p: Preset) {
		const map: Record<Preset, string[]> = {
			start: ['entry'],
			working: ['entry', 'mid'],
			deep: ['mid', 'senior'],
		};
		const already = preset === p;
		go({ ...browse, difficulty: already ? [] : map[p] }, false);
	}
	function setQ(q: string) {
		go({ ...browse, q }, false);
	}
	function clearAll() {
		go({ ...browse, kind: [], domain: [], difficulty: [], uses: [], patterns: [], q: '' }, false);
	}
	function selectItem(slug: string) {
		go({ ...browse, item: slug, mode: 'detail' }, true);
	}
	function setMode(mode: Mode) {
		go({ ...browse, mode }, true);
	}

	function moveFocus(delta: number) {
		const next = Math.max(0, Math.min(filtered.length - 1, activeIndex + delta));
		activeIndex = next;
		list?.focusRowAt(next);
	}
	function setActive(index: number) {
		activeIndex = index;
		list?.focusRowAt(index);
	}

	function closeLegend() {
		legendOpen = false;
		queueMicrotask(() => list?.focusList());
	}

	function onKey(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		const typing =
			!!target &&
			(target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

		if (e.key === 'Escape') {
			if (legendOpen) {
				e.preventDefault();
				closeLegend();
				return;
			}
			if (typing) {
				if (target?.id === 'design-search' && browse.q) {
					e.preventDefault();
					setQ('');
					queueMicrotask(() => list?.focusList());
					return;
				}
				target?.blur();
				return;
			}
			if (filtersOpen) {
				e.preventDefault();
				filtersOpen = false;
				return;
			}
			if (browse.mode === 'detail') {
				e.preventDefault();
				setMode('catalogue');
				queueMicrotask(() => list?.focusRowAt(activeIndex));
			}
			return;
		}

		if (typing || legendOpen) return;

		switch (e.key) {
			case '/':
				e.preventDefault();
				e.stopPropagation();
				list?.focusSearch();
				break;
			case 'j':
			case 'ArrowDown':
				e.preventDefault();
				moveFocus(1);
				break;
			case 'k':
			case 'ArrowUp':
				e.preventDefault();
				moveFocus(-1);
				break;
			case 'Home':
				e.preventDefault();
				setActive(0);
				break;
			case 'End':
				e.preventDefault();
				setActive(filtered.length - 1);
				break;
			case 'Enter': {
				const row = filtered[activeIndex];
				if (list?.listHasFocus() && row) {
					e.preventDefault();
					selectItem(row.slug);
				}
				break;
			}
			case 'f':
				e.preventDefault();
				if (facets) facets.focusFirst();
				else {
					// The facet rail is hidden behind the Filters toggle on narrow
					// screens: open it, then move focus into it once it renders.
					filtersOpen = true;
					void tick().then(() => facets?.focusFirst());
				}
				break;
			case 'g':
				e.preventDefault();
				setMode('graph');
				break;
			case 'c':
				e.preventDefault();
				setMode(browse.item ? 'detail' : 'catalogue');
				break;
			case '?':
				e.preventDefault();
				legendOpen = true;
				break;
		}
	}

	$effect(() => {
		window.addEventListener('keydown', onKey, true);
		return () => window.removeEventListener('keydown', onKey, true);
	});
</script>

<svelte:head>
	<title>System design · metal to market</title>
	<meta
		name="description"
		content="Browse the system designs by kind, domain, difficulty, the components they use, and the patterns they apply, and open any one as a map."
	/>
</svelte:head>

<div class="workspace">
	<header class="ws-head">
		<div class="ws-title">
			<p class="eyebrow">Reasoning</p>
			<h1>System design</h1>
		</div>
		<ModeSwitcher mode={browse.mode} hasItem={!!selectedDesign} onMode={setMode} />
	</header>

	{#if isWide}
		<aside class="ws-facets" aria-label="Filters">
			<FacetRail
				bind:this={facets}
				rows={data.rows}
				{browse}
				onToggle={toggleFacet}
				onClear={clearAll}
			/>
		</aside>
	{/if}

	<section class="ws-list" aria-label="Catalogue" hidden={isNarrow && browse.mode === 'detail'}>
		{#if !isWide}
			<div class="list-controls">
				<button
					type="button"
					class="filters-toggle"
					aria-expanded={filtersOpen}
					onclick={() => (filtersOpen = !filtersOpen)}
				>
					Filters{filterCount ? ` (${filterCount})` : ''}
				</button>
				{#if isNarrow}
					<button type="button" class="show-map" onclick={() => setMode('graph')}>Show map</button>
				{/if}
			</div>
		{/if}

		{#if !isWide && filtersOpen}
			<div class="facet-panel" class:tray={isNarrow}>
				{#if isNarrow}
					<div class="tray-head">
						<p class="count tabular">
							{filtered.length} of {total} designs
						</p>
						<button type="button" class="show-results" onclick={() => (filtersOpen = false)}>
							Show {filtered.length}
							{filtered.length === 1 ? 'result' : 'results'}
						</button>
					</div>
				{/if}
				<FacetRail
					bind:this={facets}
					rows={data.rows}
					{browse}
					onToggle={toggleFacet}
					onClear={clearAll}
				/>
			</div>
		{/if}

		<ListPane
			bind:this={list}
			rows={filtered}
			{total}
			selected={browse.item}
			bind:activeIndex
			q={browse.q}
			onQ={setQ}
			onSelect={selectItem}
			activePreset={preset}
			onPreset={setPreset}
		/>
	</section>

	<main class="ws-main" aria-label="Design" hidden={isNarrow && browse.mode === 'catalogue'}>
		{#if browse.mode === 'detail' && selectedDesign}
			<DetailPane
				design={selectedDesign}
				{panels}
				{usedBy}
				onOpen={selectItem}
				onClose={() => {
					setMode('catalogue');
					queueMicrotask(() => list?.focusRowAt(activeIndex));
				}}
			/>
		{:else if browse.mode === 'graph'}
			<GraphMode {designs} selected={browse.item} onSelect={selectItem} />
		{:else}
			<div class="intro">
				<h2>Browse the catalogue</h2>
				<p>
					{total} designs: products that are whole systems, components a product page hand-waves, and
					the patterns they share. Filter by kind, domain, difficulty, the components a design uses, or
					the patterns it applies, or start from a learning-order preset above the list.
				</p>
				<p>
					Select a row to read its map and spine here, or switch to the graph to see the
					dependencies across the whole set. Press <kbd>?</kbd> for the keyboard shortcuts.
				</p>
			</div>
		{/if}
	</main>
</div>

{#if isNarrow && browse.mode === 'graph'}
	<div class="map-overlay">
		<div class="overlay-head">
			<p class="eyebrow">Dependency map</p>
			<button type="button" class="show-map" onclick={() => setMode('catalogue')}
				>Close the map</button
			>
		</div>
		<GraphMode {designs} selected={browse.item} onSelect={selectItem} />
	</div>
{/if}

<KeyLegend open={legendOpen} onClose={closeLegend} />

<style>
	.workspace {
		height: calc(100svh - 7rem);
		display: grid;
		grid-template-columns: var(--rail) 22rem minmax(0, 1fr);
		grid-template-rows: auto minmax(0, 1fr);
		gap: 0 1.4rem;
		overflow: hidden;
	}
	.ws-head {
		grid-column: 1 / -1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 0.8rem;
		border-bottom: 1px solid var(--hairline);
	}
	.ws-title h1 {
		font-size: var(--t-4);
		letter-spacing: -0.02em;
		margin: 0.15rem 0 0;
	}
	.ws-title .eyebrow {
		margin: 0;
	}

	.ws-facets {
		grid-column: 1;
		grid-row: 2;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 1rem 0.2rem 2rem 0;
		min-height: 0;
	}
	.ws-list {
		grid-column: 2;
		grid-row: 2;
		display: flex;
		flex-direction: column;
		min-height: 0;
		padding-top: 1rem;
	}
	.ws-main {
		grid-column: 3;
		grid-row: 2;
		overflow-y: auto;
		overscroll-behavior: contain;
		min-height: 0;
		padding: 1rem 0 3rem;
	}

	.list-controls {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.7rem;
	}
	.filters-toggle,
	.show-map {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		padding: 0.32rem 0.8rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		cursor: pointer;
	}
	.filters-toggle:hover,
	.show-map:hover {
		border-color: var(--signal);
	}

	.facet-panel {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1rem;
		margin-bottom: 0.8rem;
		max-height: 60%;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.facet-panel.tray {
		position: fixed;
		inset: 0;
		z-index: 55;
		margin: 0;
		border: 0;
		border-radius: 0;
		max-height: none;
		overflow-y: auto;
		padding: 1.2rem 1.1rem 3rem;
	}
	.tray-head {
		position: sticky;
		top: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 0.7rem;
		margin-bottom: 0.7rem;
		border-bottom: 1px solid var(--hairline);
		background: var(--die);
	}
	.tray-head .count {
		margin: 0;
		font-size: 0.85rem;
		color: var(--ink);
	}
	.show-results {
		border: 0;
		border-radius: 999px;
		background: var(--ink);
		color: var(--substrate);
		padding: 0.32rem 0.9rem;
		font: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}

	.intro {
		max-width: var(--measure);
	}
	.intro h2 {
		font-size: var(--t-4);
		margin: 0 0 0.6rem;
	}
	.intro p {
		color: var(--ink);
		margin: 0 0 0.8rem;
	}
	.intro kbd {
		font-family: var(--font-data);
		font-size: 0.78rem;
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0 0.3rem;
	}

	.map-overlay {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		background: var(--substrate);
		padding: 1rem 1rem 2rem;
	}
	.overlay-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.map-overlay :global(.graph) {
		flex: 1;
		min-height: 0;
	}

	@media (max-width: 1199px) {
		.workspace {
			grid-template-columns: 21rem minmax(0, 1fr);
		}
		.ws-list {
			grid-column: 1;
		}
		.ws-main {
			grid-column: 2;
		}
	}
	@media (max-width: 899px) {
		.workspace {
			height: calc(100dvh - 8.5rem);
			grid-template-columns: 1fr;
			gap: 0;
		}
		.ws-list,
		.ws-main {
			grid-column: 1;
		}
		.ws-list[hidden],
		.ws-main[hidden] {
			display: none;
		}
	}
</style>
