<script lang="ts">
	/**
	 * The facet rail: five groups of checkboxes, each value showing the count
	 * checking it would yield. The `uses` and `patterns` facets each carry their
	 * own search box and sort by count, because they hold every component and
	 * every pattern across the catalogue.
	 */
	import { FACETS, type BrowseState, type DesignRow, type FacetKey } from './types';
	import { facetValues } from './filter';

	let {
		rows,
		browse,
		onToggle,
		onClear,
	}: {
		rows: DesignRow[];
		browse: BrowseState;
		onToggle: (facet: FacetKey, value: string) => void;
		onClear: () => void;
	} = $props();

	const labels: Record<FacetKey, string> = {
		kind: 'Kind',
		domain: 'Domain',
		difficulty: 'Difficulty',
		uses: 'Uses',
		patterns: 'Patterns',
	};

	const valuesFor = (facet: FacetKey) => facetValues(rows, browse, facet);

	let usesFilter = $state('');
	let patternsFilter = $state('');
	const usesNeedle = $derived(usesFilter.trim().toLowerCase());
	const patternsNeedle = $derived(patternsFilter.trim().toLowerCase());

	/** The values of a facet, with the uses and patterns searches applied. */
	function shownValues(facet: FacetKey) {
		const all = valuesFor(facet);
		if (facet === 'uses' && usesNeedle)
			return all.filter((v) => v.value.toLowerCase().includes(usesNeedle));
		if (facet === 'patterns' && patternsNeedle)
			return all.filter((v) => v.value.toLowerCase().includes(patternsNeedle));
		return all;
	}

	let rootEl = $state<HTMLElement | null>(null);
	/** Move focus to the first facet checkbox, for the `f` shortcut. */
	export function focusFirst() {
		rootEl?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
	}

	const totalActive = $derived(FACETS.reduce((n, f) => n + browse[f].length, 0));
</script>

<div class="facets" bind:this={rootEl}>
	<div class="facets-head">
		<p class="eyebrow">Filters</p>
		{#if totalActive > 0}
			<button type="button" class="clear" onclick={onClear}>Clear all</button>
		{/if}
	</div>

	{#each FACETS as facet (facet)}
		<fieldset class="facet">
			<legend>{labels[facet]}</legend>

			{#if facet === 'uses'}
				<label class="uses-search">
					<span class="sr-only">Search the uses values</span>
					<input
						type="search"
						placeholder="Find a component"
						autocomplete="off"
						spellcheck="false"
						bind:value={usesFilter}
					/>
				</label>
			{:else if facet === 'patterns'}
				<label class="uses-search">
					<span class="sr-only">Search the pattern values</span>
					<input
						type="search"
						placeholder="Find a pattern"
						autocomplete="off"
						spellcheck="false"
						bind:value={patternsFilter}
					/>
				</label>
			{/if}

			<ul class="values">
				{#each shownValues(facet) as item (item.value)}
					<li>
						<label
							class="value"
							class:zero={item.count === 0 && !browse[facet].includes(item.value)}
						>
							<input
								type="checkbox"
								checked={browse[facet].includes(item.value)}
								onchange={() => onToggle(facet, item.value)}
							/>
							<span class="value-name">{item.value}</span>
							<span class="value-count tabular">{item.count}</span>
						</label>
					</li>
				{/each}
			</ul>

			{#if facet === 'uses' && shownValues(facet).length === 0}
				<p class="uses-empty">No component matches "{usesFilter.trim()}".</p>
			{:else if facet === 'patterns' && shownValues(facet).length === 0}
				<p class="uses-empty">No pattern matches "{patternsFilter.trim()}".</p>
			{/if}
		</fieldset>
	{/each}
</div>

<style>
	.facets {
		display: flex;
		flex-direction: column;
		gap: 1.2rem;
	}
	.facets-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
	}
	.clear {
		border: 0;
		background: transparent;
		padding: 0;
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--signal);
		cursor: pointer;
	}
	.clear:hover {
		text-decoration: underline;
	}

	.facet {
		border: 0;
		margin: 0;
		padding: 0;
		min-width: 0;
	}
	.facet legend {
		font-family: var(--font-data);
		font-size: 0.72rem;
		font-weight: 500;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--steel);
		padding: 0 0 0.4rem;
	}

	.uses-search input {
		width: 100%;
		margin-bottom: 0.4rem;
		padding: 0.3rem 0.5rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.8rem;
	}
	.uses-search input:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
	}
	.uses-empty {
		margin: 0.2rem 0 0;
		font-size: 0.78rem;
		color: var(--steel);
	}

	.values {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		max-height: 14rem;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.value {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.18rem 0.3rem;
		border-radius: 6px;
		cursor: pointer;
		font-size: 0.84rem;
	}
	.value:hover {
		background: var(--sunken);
	}
	.value input {
		flex: none;
		width: 0.95rem;
		height: 0.95rem;
		accent-color: var(--signal);
	}
	.value-name {
		flex: 1;
		min-width: 0;
		color: var(--ink);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.value-count {
		color: var(--steel);
		font-size: 0.76rem;
	}
	.value.zero .value-name,
	.value.zero .value-count {
		color: var(--steel);
		opacity: 0.55;
	}
</style>
