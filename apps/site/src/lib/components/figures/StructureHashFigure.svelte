<script lang="ts">
	import StructureBuilder from '$lib/components/interactive/structure/StructureBuilder.svelte';
	import { HASH_PRESET } from '$lib/components/interactive/structure/presets';
</script>

<figure class="chart">
	<StructureBuilder preset={HASH_PRESET} />
	<figcaption>{HASH_PRESET.caption}</figcaption>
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
