<script lang="ts">
	import { onMount } from 'svelte';
	import type { FlowGraph } from './types';

	/**
	 * A flow diagram: a pannable, zoomable Svelte Flow graph with a minimap, the
	 * strideguide feel. Flow is client-only, so it is imported on mount and a plain
	 * static outline is shown until it loads, which keeps the prerendered page
	 * useful and the diagram interactive once the page is live.
	 */
	let {
		graph,
		highlight = [],
		height = 360,
		caption = '',
	}: { graph: FlowGraph; highlight?: string[]; height?: number; caption?: string } = $props();

	type CanvasComponent = typeof import('./FlowCanvas.svelte')['default'];
	let Canvas = $state<CanvasComponent | null>(null);

	onMount(async () => {
		Canvas = (await import('./FlowCanvas.svelte')).default;
	});
</script>

<figure class="diagram">
	{#if Canvas}
		{@const C = Canvas}
		<div class="host" style={`height: ${height}px`}><C {graph} {highlight} /></div>
	{:else}
		<div class="fallback">
			{#each graph.groups as g (g.id)}
				<div class="fg">
					<span class="fgl">{g.label}</span>
					<span class="fgn">
						{graph.nodes
							.filter((n) => n.group === g.id)
							.map((n) => n.label)
							.join(' · ')}
					</span>
				</div>
			{/each}
		</div>
	{/if}
	{#if caption}
		<figcaption>{caption}</figcaption>
	{/if}
</figure>

<style>
	.diagram {
		margin: 1.8rem 0;
	}
	.host {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		overflow: hidden;
		background: var(--die);
	}
	.fallback {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem;
	}
	.fg {
		display: flex;
		gap: 0.7rem;
		align-items: baseline;
	}
	.fgl {
		font-family: var(--font-data);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--steel);
		min-width: 8rem;
	}
	.fgn {
		font-size: 0.85rem;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
