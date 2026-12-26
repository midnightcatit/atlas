<script lang="ts">
	import Pathfinder from '$lib/components/interactive/graph/Pathfinder.svelte';
</script>

<figure class="chart">
	<Pathfinder />
	<figcaption>The same graph controls drive all five walks. Switch the algorithm and the graph changes to match, so the shape on screen always fits the story.</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
