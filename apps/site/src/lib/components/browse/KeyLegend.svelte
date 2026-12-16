<script lang="ts">
	/**
	 * The keyboard legend, opened with `?` and dismissed with Escape or the close
	 * button. It takes focus when it opens and the page returns focus to the list
	 * when it closes.
	 */
	let { open, onClose }: { open: boolean; onClose: () => void } = $props();

	let closeEl = $state<HTMLButtonElement | null>(null);
	$effect(() => {
		if (open) closeEl?.focus();
	});

	const keys: [string, string][] = [
		['/', 'Focus the catalogue search'],
		['j / Down', 'Focus the next row'],
		['k / Up', 'Focus the previous row'],
		['Home / End', 'Focus the first or last row'],
		['Enter', 'Open the focused design in the main pane'],
		['Escape', 'Close the detail pane, or clear the search'],
		['f', 'Move focus to the first facet'],
		['g', 'Switch to graph mode'],
		['c', 'Switch to catalogue or detail'],
		['Space', 'Toggle the focused facet value'],
		['?', 'Show this legend'],
	];
</script>

{#if open}
	<div class="scrim" role="presentation" onclick={onClose}></div>
	<div class="legend" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
		<div class="legend-head">
			<p class="eyebrow">Keyboard</p>
			<button bind:this={closeEl} type="button" class="close" onclick={onClose}>Close</button>
		</div>
		<dl>
			{#each keys as [k, action] (k)}
				<div>
					<dt><kbd>{k}</kbd></dt>
					<dd>{action}</dd>
				</div>
			{/each}
		</dl>
	</div>
{/if}

<style>
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 60;
		background: color-mix(in oklab, var(--ink) 40%, transparent);
	}
	.legend {
		position: fixed;
		z-index: 61;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: min(30rem, 92vw);
		max-height: 86vh;
		overflow-y: auto;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.1rem 1.2rem;
	}
	.legend-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.8rem;
	}
	.close {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		background: var(--die);
		padding: 0.2rem 0.7rem;
		font: inherit;
		font-size: 0.8rem;
		color: var(--ink);
		cursor: pointer;
	}
	.close:hover {
		border-color: var(--signal);
	}
	dl {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	dl > div {
		display: grid;
		grid-template-columns: 8rem 1fr;
		gap: 0.8rem;
		align-items: baseline;
	}
	dt {
		margin: 0;
	}
	dd {
		margin: 0;
		font-size: 0.88rem;
		color: var(--steel);
	}
	kbd {
		font-family: var(--font-data);
		font-size: 0.74rem;
		color: var(--ink);
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0.1rem 0.4rem;
	}
</style>
