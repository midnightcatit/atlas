<script lang="ts">
	import TreeBuilder from '$lib/components/interactive/tree/TreeBuilder.svelte';
	import { BTREE_PRESET } from '$lib/components/interactive/tree/presets';
</script>

<figure class="chart">
	<TreeBuilder preset={BTREE_PRESET} />
	<figcaption>{BTREE_PRESET.caption}</figcaption>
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
