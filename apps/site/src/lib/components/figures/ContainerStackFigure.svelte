<script lang="ts">
	import ContainerBuilder from '$lib/components/interactive/container/ContainerBuilder.svelte';
	import { STACK_PRESET } from '$lib/components/interactive/container/presets';
</script>

<figure class="chart">
	<ContainerBuilder preset={STACK_PRESET} />
	<figcaption>{STACK_PRESET.caption}</figcaption>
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
