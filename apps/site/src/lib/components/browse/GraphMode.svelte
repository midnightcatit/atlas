<script lang="ts">
	/**
	 * Graph mode: the dependency map over the whole catalogue, designs as nodes
	 * and uses edges drawn from each design's components and patterns. Clicking a
	 * node selects that design in master-detail. The engine is the concept-map
	 * canvas, which is client-only, so it is imported on mount with a text list
	 * as the fallback.
	 */
	import { onMount } from 'svelte';
	import type { Design } from '@m2m/curriculum';
	import type { GraphNode, GraphNodeKind, GraphView } from '$lib/components/diagram/types';

	let {
		designs,
		selected,
		onSelect,
	}: {
		designs: Design[];
		selected: string | null;
		onSelect: (slug: string) => void;
	} = $props();

	const kindFor: Record<string, GraphNodeKind> = {
		product: 'system',
		component: 'service',
		pattern: 'technique',
	};

	const view: GraphView = $derived.by(() => {
		const ids = new Set(designs.map((d) => d.slug));
		const nodes: GraphNode[] = designs.map((d) => ({
			id: d.slug,
			label: d.title,
			kind: kindFor[d.kind] ?? 'concept',
			note: d.domain,
		}));
		const edges: GraphView['edges'] = [];
		const seen = new Set<string>();
		for (const d of designs) {
			for (const ref of [...d.components, ...d.patterns]) {
				if (ref === d.slug || !ids.has(ref)) continue;
				const key = `${d.slug}->${ref}`;
				if (seen.has(key)) continue;
				seen.add(key);
				edges.push({ from: d.slug, to: ref, kind: 'depends' });
			}
		}
		return {
			id: 'design-dependencies',
			title: 'Design dependencies',
			lede: 'Every design, with an edge to each component and pattern it uses. Select a node to open it.',
			direction: 'auto',
			nodes,
			edges,
		};
	});

	type GraphComponent = (typeof import('$lib/components/diagram/SystemGraph.svelte'))['default'];
	let Graph = $state<GraphComponent | null>(null);
	onMount(async () => {
		Graph = (await import('$lib/components/diagram/SystemGraph.svelte')).default;
	});

	const focused = $derived(selected);
</script>

<div class="graph">
	{#if Graph}
		{@const G = Graph}
		<G {view} focusedId={focused} onNode={(n) => onSelect(n.id)} />
	{:else}
		<ul class="fallback">
			{#each view.nodes as n (n.id)}
				<li><button type="button" onclick={() => onSelect(n.id)}>{n.label}</button></li>
			{/each}
		</ul>
	{/if}

	<div class="key" aria-hidden="true">
		<span><i class="k-system"></i>product</span>
		<span><i class="k-service"></i>component</span>
		<span><i class="k-technique"></i>pattern</span>
		<span class="edge"><i></i>uses</span>
	</div>
</div>

<style>
	.graph {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		height: 100%;
		min-height: 0;
	}
	.graph :global(.sg-graph) {
		flex: 1;
		min-height: 0;
		height: 100%;
	}
	.fallback {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.fallback button {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.3rem 0.6rem;
		font: inherit;
		font-size: 0.85rem;
		color: var(--ink);
		cursor: pointer;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 0.9rem;
		font-family: var(--font-data);
		font-size: 0.72rem;
		color: var(--steel);
	}
	.key span {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	.key i {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 3px;
		display: inline-block;
	}
	.k-system {
		background: var(--clock);
	}
	.k-service {
		background: var(--signal);
	}
	.k-technique {
		background: var(--copper);
	}
	.edge i {
		width: 1rem;
		height: 2px;
		border-radius: 0;
		background: var(--steel);
	}
</style>
