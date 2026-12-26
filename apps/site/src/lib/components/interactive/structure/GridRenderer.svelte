<script lang="ts">
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from '../motion';
	import type { ArrayState } from './verdict';

	/**
	 * The grid renderer: a contiguous array drawn as a row of slots, the filled
	 * ones holding a value and the rest empty up to the allocated capacity. It is
	 * presentational except for the move gesture: when `interactive`, a filled slot
	 * can be dragged onto another, and the same move can be made from the keyboard.
	 * The move is the only edit the grid offers; everything else is an operation
	 * the panel above it composes.
	 *
	 * Cells are keyed by the value's stable id, not by the slot index, so a value
	 * that changes index slides across the row (Svelte's flip) instead of being
	 * reprinted in its new slot.
	 */
	let {
		data,
		focus = [],
		interactive = false,
		onMove,
	}: {
		data: ArrayState;
		focus?: (number | string)[];
		interactive?: boolean;
		onMove?: (from: number, to: number) => void;
	} = $props();

	// How long a value takes to travel one or more slots. Reduced motion cancels
	// the tween, so a shifted value lands in place with no travel.
	const slideMs = prefersReducedMotion() ? 0 : 420;

	// One cell per position: the values in order, each keyed by its id, then empty
	// slots out to capacity. A hole in the middle of a shift is a value cell with
	// no text, so the gap itself can be seen moving.
	const cells = $derived.by(() => {
		const out: { key: string; value: string; filled: boolean; index: number }[] = [];
		data.items.forEach((it, i) => out.push({ key: it.id, value: it.hole ? '' : it.value, filled: !it.hole, index: i }));
		for (let i = data.items.length; i < data.capacity; i++) out.push({ key: `empty-${i}`, value: '', filled: false, index: i });
		return out;
	});

	const focusSet = $derived(new Set(focus.filter((f): f is number => typeof f === 'number')));

	let cursor = $state(0);
	let pick = $state<number | null>(null);
	let dragFrom = $state<number | null>(null);

	function isFilled(i: number): boolean {
		return i < data.items.length && !data.items[i]?.hole;
	}

	function move(from: number, to: number) {
		if (from === to || !isFilled(from) || !isFilled(to)) return;
		onMove?.(from, to);
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') {
			e.preventDefault();
			cursor = Math.min(data.capacity - 1, cursor + 1);
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			cursor = Math.max(0, cursor - 1);
		} else if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			if (pick === null) {
				if (isFilled(cursor)) pick = cursor;
			} else {
				move(pick, cursor);
				pick = null;
			}
		} else if (e.key === 'Escape') {
			pick = null;
		}
	}
</script>

<div class="grid" role="grid" aria-label={`Array of ${data.items.length} values in ${data.capacity} slots`}>
	<div class="row" role="row">
		{#each cells as cell (cell.key)}
			{@const filled = cell.filled}
			<div
				class="slot"
				class:filled
				class:empty={!filled}
				class:focus={focusSet.has(cell.index)}
				class:picked={pick === cell.index}
				class:dragging={dragFrom === cell.index}
				role="gridcell"
				tabindex={interactive && cursor === cell.index ? 0 : -1}
				aria-label={filled ? `Index ${cell.index}: ${cell.value}` : `Index ${cell.index}: empty`}
				onfocus={() => (cursor = cell.index)}
				onkeydown={interactive ? onKey : undefined}
				draggable={interactive && filled}
				ondragstart={(e) => {
					dragFrom = cell.index;
					e.dataTransfer?.setData('text/plain', String(cell.index));
				}}
				ondragover={(e) => {
					if (interactive && dragFrom !== null) e.preventDefault();
				}}
				ondrop={(e) => {
					e.preventDefault();
					if (dragFrom !== null) move(dragFrom, cell.index);
					dragFrom = null;
				}}
				ondragend={() => (dragFrom = null)}
				animate:flip={{ duration: slideMs }}
			>
				<span class="value tabular">{filled ? cell.value : ''}</span>
				<span class="index tabular">{cell.index}</span>
			</div>
		{/each}
	</div>
</div>

<style>
	.grid {
		overflow-x: auto;
		padding-bottom: 0.2rem;
	}
	.row {
		display: flex;
		gap: 0.3rem;
	}
	.slot {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 2.6rem;
		height: 2.9rem;
		border: 1px solid var(--hairline-strong);
		border-radius: 7px;
		background: var(--sunken);
		transition:
			border-color var(--dur-1) var(--ease-standard),
			box-shadow var(--dur-1) var(--ease-standard);
	}
	.slot.filled {
		background: color-mix(in oklab, var(--chart-1) 10%, var(--die));
		border-color: color-mix(in oklab, var(--chart-1) 45%, var(--hairline-strong));
	}
	.slot.empty {
		border-style: dashed;
	}
	.slot.focus {
		border-color: var(--signal);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 28%, transparent);
	}
	.slot.picked {
		border-color: var(--copper);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--copper) 28%, transparent);
	}
	.slot.dragging {
		opacity: 0.5;
	}
	.slot:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 2px;
	}
	.value {
		font-size: 0.95rem;
		color: var(--ink);
		line-height: 1;
	}
	.index {
		position: absolute;
		bottom: 2px;
		font-size: 0.6rem;
		color: var(--steel);
	}
</style>
