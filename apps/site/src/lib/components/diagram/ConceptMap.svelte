<script lang="ts">
	import { onMount } from 'svelte';
	import { EDGE_KINDS, NODE_KINDS, type GraphNode, type GraphView } from './types';
	import { GRAPH_PALETTE } from './palette';
	import { graphTheme } from './graphTheme.svelte';

	/**
	 * The concept map, on the study-guide diagram engine: Svelte Flow with an ELK
	 * layout in a worker, typed nodes and edges, hover focus, and a detail panel
	 * that opens on click. The engine is client-only, so it is imported on mount
	 * with a text fallback.
	 *
	 * The edges carry a relationship ("builds on", "leads to"), so their labels
	 * are drawn on every arrow rather than hidden until hover: the map exists to
	 * show how the parts depend on each other, and an unlabeled arrow would not.
	 */
	let { view }: { view: GraphView } = $props();

	type SystemGraphComponent = typeof import('./SystemGraph.svelte')['default'];
	type DetailComponent = typeof import('./NodeDetail.svelte')['default'];
	let Graph = $state<SystemGraphComponent | null>(null);
	let Detail = $state<DetailComponent | null>(null);
	let selected = $state<GraphNode | null>(null);

	const theme = graphTheme();
	const palette = $derived(GRAPH_PALETTE[theme.current]);

	onMount(async () => {
		Graph = (await import('./SystemGraph.svelte')).default;
		Detail = (await import('./NodeDetail.svelte')).default;
	});
</script>

<div class="wrap">
	{#if Graph && Detail}
		{@const G = Graph}
		{@const D = Detail}
		<G {view} edgeLabels onNode={(n) => (selected = n)} onPane={() => (selected = null)} />
		{#if selected}
			<D node={selected} onClose={() => (selected = null)} />
		{/if}
	{:else}
		<div class="fallback">
			{#each view.nodes as n (n.id)}
				<span>{n.label}</span>
			{/each}
		</div>
	{/if}

	<div class="key">
		<div class="key-group">
			<span class="eyebrow">Nodes</span>
			<ul>
				{#each NODE_KINDS as k (k)}
					<li><i style={`background: ${palette.kinds[k].rail}`}></i>{k}</li>
				{/each}
			</ul>
		</div>
		<div class="key-group">
			<span class="eyebrow">Edges</span>
			<ul>
				{#each EDGE_KINDS as k (k)}
					<li><i style={`background: ${palette.edgeKinds[k]}`}></i>{k}</li>
				{/each}
			</ul>
		</div>
	</div>
</div>

<style>
	.wrap {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
	}
	/* The map spans the content width with a height big enough to read a layer at
	   a time, without taking the whole page. */
	.wrap :global(.sg-graph) {
		height: 560px;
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
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 1.4rem;
	}
	.key-group ul {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.9rem;
		margin: 0.4rem 0 0;
		padding: 0;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.key li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.key i {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 3px;
	}
</style>
