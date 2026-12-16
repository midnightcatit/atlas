<script lang="ts">
	/**
	 * The mode switcher: catalogue, detail, graph. One control over the main pane;
	 * switching never reloads the list and never moves the reader's place in it.
	 */
	import type { Mode } from './types';

	let {
		mode,
		hasItem,
		onMode,
	}: {
		mode: Mode;
		hasItem: boolean;
		onMode: (mode: Mode) => void;
	} = $props();

	const modes: { id: Mode; label: string; hint: string }[] = [
		{ id: 'catalogue', label: 'Catalogue', hint: 'the list and how to use it' },
		{ id: 'detail', label: 'Detail', hint: 'the selected design' },
		{ id: 'graph', label: 'Graph', hint: 'the dependency map' },
	];
</script>

<div class="modes" role="group" aria-label="Workspace mode">
	{#each modes as m (m.id)}
		<button
			type="button"
			class:active={mode === m.id}
			aria-pressed={mode === m.id}
			disabled={m.id === 'detail' && !hasItem}
			title={m.hint}
			onclick={() => onMode(m.id)}
		>
			{m.label}
		</button>
	{/each}
</div>

<style>
	.modes {
		display: inline-flex;
		gap: 2px;
		padding: 2px;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
	}
	.modes button {
		border: 0;
		background: transparent;
		border-radius: 999px;
		padding: 0.28rem 0.85rem;
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--steel);
		cursor: pointer;
	}
	.modes button:hover:not(:disabled) {
		color: var(--ink);
	}
	.modes button.active {
		background: var(--ink);
		color: var(--substrate);
	}
	.modes button:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
</style>
