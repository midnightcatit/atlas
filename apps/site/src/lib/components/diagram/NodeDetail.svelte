<script lang="ts">
	/**
	 * The detail behind a concept-map node. A node points at a real page, so this
	 * shows the node's kind, label and note, and links out: to the page the node
	 * points at, and to a deeper map when there is one.
	 */
	import type { GraphNode } from './types';

	let { node, onClose }: { node: GraphNode; onClose: () => void } = $props();

	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={keydown} />

<div class="backdrop" role="dialog" aria-modal="true" aria-label={node.label}>
	<button type="button" class="scrim" aria-label="Close" onclick={onClose}></button>
	<div class="panel card">
		<div class="head">
			<div>
				<span class="chip">{node.kind}</span>
				<h2>{node.label}</h2>
			</div>
			<button type="button" class="close" onclick={onClose}>Close</button>
		</div>
		{#if node.note}<p class="note">{node.note}</p>{/if}
		<div class="actions">
			{#if node.href}
				<a class="go" href={node.href} onclick={onClose}>Open {node.label} →</a>
			{/if}
			{#if node.childGraphId}
				<a class="go drill" href={`/map/${node.childGraphId}`} onclick={onClose}
					>Drill into this map →</a
				>
			{/if}
		</div>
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
		max-width: 30rem;
		width: 100%;
		max-height: 82vh;
		overflow: auto;
		padding: 1.2rem 1.3rem;
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
		animation: pop-in 0.16s var(--ease-standard) both;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}
	.head h2 {
		font-size: 1.15rem;
		margin: 0.3rem 0 0;
	}
	.chip {
		font-family: var(--font-data);
		font-size: 0.66rem;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		color: var(--steel);
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.1rem 0.55rem;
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
	.note {
		margin: 0.7rem 0 0;
		font-size: 0.9rem;
		color: var(--steel);
		line-height: 1.6;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 1rem;
	}
	.go {
		display: inline-block;
		border: 1px solid var(--hairline-strong);
		border-radius: var(--radius);
		padding: 0.4rem 0.8rem;
		font-size: 0.85rem;
		color: var(--ink);
	}
	.go:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	.drill {
		background: var(--ink);
		color: var(--die);
		border-color: var(--ink);
	}
</style>
