<script lang="ts">
	import AlgoStepper from './AlgoStepper.svelte';
	import type { AlgoPreset } from './core';

	/**
	 * The figure chrome around one stepper: the interactive card, its caption, and
	 * the rise-in that every figure in the site shares. A per-algorithm wrapper is
	 * a two-line file that hands this its preset.
	 */
	let { preset }: { preset: AlgoPreset } = $props();
</script>

<figure class="interactive">
	<AlgoStepper {preset} />
	<figcaption>{preset.caption}</figcaption>
</figure>

<style>
	.interactive {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
