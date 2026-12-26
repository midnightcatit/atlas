<script lang="ts">
	import { flip } from 'svelte/animate';
	import { fly } from 'svelte/transition';
	import { prefersReducedMotion } from '../motion';
	import type { LinearItem } from './verdict';

	/**
	 * The linear renderer: a stack, a queue, or a deque drawn as a row of cells from
	 * the front to the back. The end labels say which end each operation touches, so
	 * the LIFO and FIFO difference is visible: a stack pushes and pops at the top (the
	 * right), a queue adds at the back (the right) and removes from the front (the
	 * left), and a deque works at both ends. The `focus` lights the cells the current
	 * step is touching.
	 *
	 * Cells are keyed by the value's stable id, not by the slot index, so a value
	 * that steps forward when the front is removed slides across the row (Svelte's
	 * flip) instead of being reprinted in its new position, and a value that enters
	 * or leaves travels in or out rather than appearing in place.
	 */
	let {
		kind,
		items,
		focus = [],
	}: {
		kind: 'stack' | 'queue' | 'deque';
		items: LinearItem[];
		focus?: number[];
	} = $props();

	// How long a value takes to travel, whether it slides to a new slot or enters
	// and leaves. Reduced motion cancels both, so a value lands in place at once.
	const travelMs = prefersReducedMotion() ? 0 : 420;

	const focusSet = $derived(new Set(focus));

	const leftLabel = $derived(kind === 'stack' ? 'bottom' : kind === 'queue' ? 'front (out)' : 'front');
	const rightLabel = $derived(kind === 'stack' ? 'top' : kind === 'queue' ? 'back (in)' : 'back');

	const ariaLabel = $derived(
		kind === 'stack'
			? `Stack of ${items.length} values, top at the right`
			: kind === 'queue'
				? `Queue of ${items.length} values, front at the left`
				: `Deque of ${items.length} values, both ends open`,
	);
</script>

<div class="linear">
	<div class="ends" aria-hidden="true">
		<span class="end">{leftLabel}</span>
		<span class="end">{rightLabel}</span>
	</div>
	<div class="row" role="list" aria-label={ariaLabel}>
		{#if items.length === 0}
			<div class="cell empty" role="listitem" aria-label="Empty">empty</div>
		{:else}
			{#each items as item, i (item.id)}
				<div
					class="cell"
					class:focus={focusSet.has(i)}
					role="listitem"
					aria-label={`Position ${i}: ${item.value}`}
					animate:flip={{ duration: travelMs }}
					in:fly={{ y: -12, duration: travelMs }}
					out:fly={{ y: -12, duration: travelMs }}
				>
					<span class="value tabular">{item.value}</span>
					<span class="pos tabular">{i}</span>
				</div>
			{/each}
		{/if}
	</div>
</div>

<style>
	.linear {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		overflow-x: auto;
		padding-bottom: 0.2rem;
	}
	.ends {
		display: flex;
		justify-content: space-between;
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.row {
		display: flex;
		gap: 0.3rem;
	}
	.cell {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 2.6rem;
		height: 2.9rem;
		padding: 0 0.3rem;
		border: 1px solid color-mix(in oklab, var(--chart-1) 45%, var(--hairline-strong));
		border-radius: 7px;
		background: color-mix(in oklab, var(--chart-1) 10%, var(--die));
		transition:
			border-color var(--dur-1) var(--ease-standard),
			box-shadow var(--dur-1) var(--ease-standard);
	}
	.cell.empty {
		min-width: 5rem;
		border-style: dashed;
		border-color: var(--hairline-strong);
		background: var(--sunken);
		color: var(--steel);
		font-size: 0.78rem;
	}
	.cell.focus {
		border-color: var(--signal);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 28%, transparent);
	}
	.value {
		font-size: 0.95rem;
		color: var(--ink);
		line-height: 1;
	}
	.pos {
		position: absolute;
		bottom: 2px;
		font-size: 0.6rem;
		color: var(--steel);
	}
</style>
