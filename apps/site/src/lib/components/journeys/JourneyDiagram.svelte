<script lang="ts">
	import { onMount } from 'svelte';
	import type { Journey } from '@m2m/curriculum';

	/**
	 * The journey diagram, the strideguide feel: a pannable, zoomable Svelte Flow
	 * graph with a minimap. Flow is client-only (it measures nodes to lay them out),
	 * so it is imported on mount and a plain static outline is shown until it loads,
	 * which keeps the prerendered page useful and the diagram interactive once the
	 * page is live.
	 */
	let { journey }: { journey: Journey } = $props();

	type FlowComponent = typeof import('./JourneyFlow.svelte')['default'];
	let Flow = $state<FlowComponent | null>(null);

	onMount(async () => {
		Flow = (await import('./JourneyFlow.svelte')).default;
	});
</script>

<figure class="diagram-wrap">
	{#if Flow}
		{@const C = Flow}
		<C {journey} />
	{:else}
		<div class="fallback">
			{#each journey.graph.groups as g (g.id)}
				<div class="fg">
					<span class="fgl">{g.label}</span>
					<span class="fgn">
						{journey.graph.nodes
							.filter((n) => n.group === g.id)
							.map((n) => n.label)
							.join(' · ')}
					</span>
				</div>
			{/each}
		</div>
	{/if}
	<figcaption>
		Boxes are services, arrows are calls, and the groups are boundaries: what is yours, what is the
		edge, and what is rented. Drag to pan and scroll to zoom.
	</figcaption>
</figure>

<style>
	.diagram-wrap {
		margin: 1.8rem 0;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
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
</style>
