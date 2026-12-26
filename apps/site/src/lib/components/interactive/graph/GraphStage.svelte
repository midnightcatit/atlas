<script lang="ts">
	import { onMount } from 'svelte';
	import type { Edge, GraphSpec, VertexState } from './model';

	/**
	 * The stage the builder and the pathfinder draw through. Svelte Flow measures
	 * nodes, so the canvas is imported only in the browser, and a plain text
	 * outline stands in until it loads. This keeps the page prerender-safe and
	 * gives a reader something to read if the canvas never mounts.
	 */
	let {
		vertices,
		edges,
		spec,
		states = {},
		labels = {},
		chosen = [],
		active = [],
		focus = [],
		height = 380,
		label = '',
		graphKey = '',
	}: {
		vertices: string[];
		edges: Edge[];
		spec: GraphSpec;
		states?: Record<string, VertexState>;
		labels?: Record<string, string>;
		chosen?: string[];
		active?: string[];
		focus?: string[];
		height?: number;
		label?: string;
		graphKey?: string;
	} = $props();

	type CanvasComponent = typeof import('./GraphCanvas.svelte')['default'];
	let Canvas = $state<CanvasComponent | null>(null);

	onMount(async () => {
		Canvas = (await import('./GraphCanvas.svelte')).default;
	});
</script>

{#if Canvas}
	{@const C = Canvas}
	<C {vertices} {edges} {spec} {states} {labels} {chosen} {active} {focus} {height} {label} {graphKey} />
{:else}
	<div class="fallback" style={`min-height:${height}px`} role="img" aria-label={label}>
		{#if vertices.length === 0}
			<p>An empty graph.</p>
		{:else}
			<ul>
				{#each vertices as v (v)}
					<li>
						<b>{v}</b>
						{#if labels[v] !== undefined}<span class="num tabular">{labels[v]}</span>{/if}
						{#if states[v]}<span class="state">{states[v]}</span>{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/if}

<style>
	.fallback {
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 1rem;
	}
	.fallback ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.85rem;
	}
	.fallback li {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
	}
	.fallback .num {
		color: var(--signal);
	}
	.fallback .state {
		color: var(--steel);
		font-size: 0.75rem;
	}
	.fallback p {
		margin: 0;
		color: var(--steel);
		font-size: 0.85rem;
	}
</style>
