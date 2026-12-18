<script lang="ts">
	/**
	 * The host for the inline [[term]] popover's "Open" action. It sits once in the
	 * layout and listens for a click on any `[data-term-open]` button, so a term in
	 * a lesson opens the same modal the index does. The term index is imported on
	 * the first open only, so the rest of the site never carries the content.
	 */
	import TermModal from './TermModal.svelte';
	import type { TermIndex, TermRecord } from '$lib/term-index';
	import type { TermPlace, TermRow } from '$lib/terms';

	let index = $state<TermIndex | null>(null);
	let open = $state<{ row: TermRow; record: TermRecord | null; places: TermPlace[] } | null>(null);
	let loading = false;

	async function ensureIndex(): Promise<TermIndex> {
		if (!index) {
			const mod = await import('$lib/term-index');
			index = mod.termIndex();
		}
		return index;
	}

	async function openTerm(key: string) {
		if (loading) return;
		loading = true;
		try {
			const idx = await ensureIndex();
			const row = idx.rows.find((r) => r.key === key);
			if (!row) return;
			open = {
				row,
				record: idx.records[row.key] ?? null,
				places: idx.places.get(row.key) ?? [],
			};
		} finally {
			loading = false;
		}
	}

	function onClick(e: MouseEvent) {
		const target = e.target as HTMLElement | null;
		const el = target?.closest?.('[data-term-open]') as HTMLElement | null;
		if (!el) return;
		const key = el.getAttribute('data-term-open');
		if (!key) return;
		e.preventDefault();
		void openTerm(key);
	}
</script>

<svelte:document onclick={onClick} />

{#if open && index}
	<TermModal
		row={open.row}
		record={open.record}
		places={open.places}
		{index}
		onClose={() => (open = null)}
	/>
{/if}
