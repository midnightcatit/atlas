<script lang="ts">
	import GridRenderer from './GridRenderer.svelte';
	import GraphRenderer from './GraphRenderer.svelte';
	import type { StructureSpec, StructureState } from './verdict';

	/**
	 * The one view the builder draws through. It picks the renderer by the state's
	 * kind, so a contiguous array gets the grid and a pointer structure gets the
	 * graph, and the builder never has to know which is which. Both renderers take
	 * the same props: the spec, the state, and what to light up.
	 */
	let {
		spec,
		state,
		focus = [],
		interactive = false,
		onMove,
	}: {
		spec: StructureSpec;
		state: StructureState;
		focus?: (number | string)[];
		interactive?: boolean;
		onMove?: (from: number, to: number) => void;
	} = $props();
</script>

{#if state.kind === 'array'}
	<GridRenderer data={state} {focus} {interactive} {onMove} />
{:else}
	<GraphRenderer {spec} data={state} {focus} />
{/if}
