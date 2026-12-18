<script lang="ts">
	/**
	 * The term modal: the dialog that opens from an index row or from an inline
	 * [[term]] popover. It is a real modal dialog, so it claims focus, holds Tab
	 * inside the panel, closes on Escape, and hands focus back to whatever opened
	 * it. The same pattern the concept-map node detail uses.
	 */
	import TermDetail from './TermDetail.svelte';
	import type { TermPlace, TermRow } from '$lib/terms';
	import type { TermIndex, TermRecord } from '$lib/term-index';

	let {
		row,
		record,
		places,
		index,
		onClose,
	}: {
		row: TermRow;
		record: TermRecord | null;
		places: TermPlace[];
		index: TermIndex;
		onClose: () => void;
	} = $props();

	let panel = $state<HTMLDivElement | null>(null);
	let restore: HTMLElement | null = null;

	$effect(() => {
		restore = document.activeElement as HTMLElement | null;
		panel?.querySelector<HTMLElement>('.close')?.focus();
		return () => restore?.focus?.();
	});

	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			onClose();
			return;
		}
		if (e.key !== 'Tab' || !panel) return;
		const focusable = [...panel.querySelectorAll<HTMLElement>('a[href], button')];
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (!first || !last) return;
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	}
</script>

<svelte:window onkeydown={keydown} />

<div class="backdrop" role="dialog" aria-modal="true" aria-labelledby="term-modal-title">
	<button type="button" class="scrim" aria-label="Close" onclick={onClose} tabindex="-1"></button>
	<div class="panel card" bind:this={panel}>
		<div class="topbar">
			<button type="button" class="close" onclick={onClose}>Close</button>
		</div>
		<TermDetail {row} {record} {places} {index} />
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
	}
	.scrim {
		position: absolute;
		inset: 0;
		border: 0;
		background: color-mix(in oklab, var(--ink) 45%, transparent);
		cursor: default;
	}
	.panel {
		position: relative;
		z-index: 1;
		max-width: 34rem;
		width: 100%;
		max-height: 84vh;
		overflow: auto;
		padding: 1.1rem 1.3rem 1.3rem;
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
		animation: pop-in 0.16s var(--ease-standard) both;
	}
	.topbar {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 0.2rem;
	}
	.close {
		border: 1px solid var(--hairline-strong);
		border-radius: 6px;
		background: none;
		color: var(--steel);
		font: inherit;
		font-size: 0.78rem;
		padding: 0.25rem 0.6rem;
		cursor: pointer;
	}
	.close:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
</style>
