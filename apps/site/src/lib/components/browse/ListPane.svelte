<script lang="ts">
	/**
	 * The list pane: the search box, the live result count, and a single-select
	 * listbox with a roving tabindex. Rows are options; selection updates the main
	 * pane, and the "open full page" action lives in the detail pane, so no option
	 * holds a link. Movement moves focus only, and Enter selects, so the map is not
	 * remounted on every arrow key.
	 */
	import type { DesignRow, Preset } from './types';
	import LearningRail from './LearningRail.svelte';

	let {
		rows,
		total,
		selected,
		activeIndex = $bindable(0),
		q,
		onQ,
		onSelect,
		activePreset,
		onPreset,
	}: {
		rows: DesignRow[];
		total: number;
		selected: string | null;
		activeIndex: number;
		q: string;
		onQ: (value: string) => void;
		onSelect: (slug: string) => void;
		activePreset: Preset | null;
		onPreset: (preset: Preset) => void;
	} = $props();

	let searchEl = $state<HTMLInputElement | null>(null);
	let rowEls: (HTMLLIElement | undefined)[] = [];

	/** Focus the catalogue search box, for the `/` shortcut. */
	export function focusSearch() {
		searchEl?.focus();
		searchEl?.select();
	}
	/** Focus a row by index, so the browser scrolls it into view in the pane. */
	export function focusRowAt(index: number) {
		const el = rowEls[index];
		if (el) el.focus();
	}
	/** Focus the active row, or the first when there is none. */
	export function focusList() {
		const index = Math.max(0, Math.min(activeIndex, rows.length - 1));
		focusRowAt(index);
	}
	/** Whether focus is currently inside the listbox. */
	export function listHasFocus(): boolean {
		return rowEls.some((el) => el === document.activeElement);
	}

	const usesLabel = (n: number) => `${n} ${n === 1 ? 'use' : 'uses'}`;
</script>

<div class="pane">
	<LearningRail active={activePreset} {onPreset} />

	<div class="search-row">
		<label class="sr-only" for="design-search">Search the catalogue</label>
		<input
			id="design-search"
			bind:this={searchEl}
			type="search"
			placeholder="Search the catalogue"
			autocomplete="off"
			spellcheck="false"
			value={q}
			oninput={(e) => onQ(e.currentTarget.value)}
			aria-describedby="design-count"
		/>
		<kbd class="hint" aria-hidden="true">/</kbd>
	</div>

	<p id="design-count" class="count tabular" role="status" aria-live="polite">
		{#if rows.length === total}
			{total} designs
		{:else}
			{rows.length} of {total} designs
		{/if}
	</p>

	{#if rows.length === 0}
		<p class="empty">No design matches these filters. Clear one to widen the set.</p>
	{:else}
		<ul class="list" role="listbox" aria-label="Designs">
			{#each rows as row, i (row.slug)}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					role="option"
					id={`design-row-${row.slug}`}
					aria-selected={row.slug === selected}
					tabindex={i === activeIndex ? 0 : -1}
					class:selected={row.slug === selected}
					bind:this={rowEls[i]}
					onclick={() => {
						activeIndex = i;
						onSelect(row.slug);
					}}
				>
					<span class="row-head">
						<span class="row-title">{row.title}</span>
						<span class="chip kind">{row.kind}</span>
					</span>
					<span class="row-lede">{row.lede}</span>
					<span class="row-meta">
						<span class="chip">{row.domain}</span>
						<span class="chip">{row.difficulty}</span>
						<span class="uses tabular">{usesLabel(row.components.length)}</span>
					</span>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.pane {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		height: 100%;
		min-height: 0;
	}

	.search-row {
		position: relative;
	}
	.search-row input {
		width: 100%;
		padding: 0.45rem 2rem 0.45rem 0.65rem;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		background: var(--die);
		color: var(--ink);
		font: inherit;
		font-size: 0.92rem;
	}
	.search-row input:focus-visible {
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

	.count {
		margin: 0;
		font-size: 0.78rem;
		color: var(--steel);
	}

	.empty {
		margin: 0;
		padding: 1rem 0;
		color: var(--steel);
		font-size: 0.9rem;
	}

	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.list [role='option'] {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.55rem 0.7rem;
		border: 1px solid var(--hairline);
		border-left: 3px solid transparent;
		border-radius: var(--radius);
		background: var(--die);
		cursor: pointer;
	}
	.list [role='option']:hover {
		border-color: var(--hairline-strong);
	}
	/* Selection is a fill plus a left border, never colour alone. */
	.list [role='option'].selected {
		background: var(--wash);
		border-left-color: var(--signal);
		border-color: color-mix(in oklab, var(--signal) 40%, var(--hairline));
	}
	.row-head {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}
	.row-title {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 0.95rem;
		color: var(--ink);
	}
	.kind {
		flex: none;
	}
	.row-lede {
		font-size: 0.82rem;
		line-height: 1.4;
		color: var(--steel);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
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
</style>
