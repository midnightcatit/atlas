<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import type { GraphView } from '$lib/components/diagram/types';

	/**
	 * A figure-level diagram, drawn by the study-guide engine rather than the old
	 * canvas. The figure's own graph shape is converted into a GraphView, so every
	 * figure gets the same look as the concept maps: ELK layout, colored arrows,
	 * hover focus, and fullscreen.
	 */
	let {
		graph,
		highlight = [],
		height = 460,
		caption = '',
		onNode,
		stops = [],
		request = null,
		fullscreen = $bindable(false),
		trace = undefined,
	}: {
		graph: import('$lib/components/flow/types').FlowGraph;
		highlight?: string[];
		height?: number;
		caption?: string;
		onNode?: (node: import('$lib/components/diagram/types').GraphNode) => void;
		/** A trace's camera stops, when the figure carries a play control. */
		stops?: import('$lib/components/diagram/cameraPath').CameraStop[];
		/** A one-shot camera move, fired when the reader steps the trace. */
		request?: import('$lib/components/diagram/cameraPath').MoveRequest | null;
		/** The map's fullscreen state, passed through so a caller can hide its
		 *  below-canvas trace control while the map owns the screen. */
		fullscreen?: boolean;
		/** The fullscreen trace row, passed straight through to the map. */
		trace?: Snippet;
	} = $props();

	type SystemGraphComponent = typeof import('$lib/components/diagram/SystemGraph.svelte')['default'];
	let SystemGraph = $state<SystemGraphComponent | null>(null);

	const view = $derived.by(() => ({
		id: 'figure',
		title: '',
		lede: '',
		direction: 'auto' as const,
		nodes: graph.nodes.map((n) => ({
			id: n.id,
			label: n.label,
			kind: 'concept' as const,
			href: n.href,
		})),
		edges: graph.edges.map((e) => ({ from: e.from, to: e.to, kind: 'feeds' as const, label: e.label })),
	}));

	onMount(async () => {
		SystemGraph = (await import('$lib/components/diagram/SystemGraph.svelte')).default;
	});
</script>

<figure class="diagram">
	{#if SystemGraph}
		{@const SG = SystemGraph}
		<div class="host" style={`height: ${height}px`}>
			<SG {view} focusedId={highlight[0] ?? null} onNode={(node) => onNode?.(node)} {stops} {request} bind:fullscreen {trace} fill />
		</div>
	{:else}
		<div class="fallback" style={`min-height: ${height}px`}>
			{#each graph.nodes as n (n.id)}
				{#if n.href}
					<a href={n.href}>{n.label}</a>
				{:else}
					<span>{n.label}</span>
				{/if}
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
		flex-wrap: wrap;
		gap: 0.5rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem;
		font-size: 0.85rem;
	}
	.fallback a {
		color: var(--signal);
		text-decoration: underline;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
