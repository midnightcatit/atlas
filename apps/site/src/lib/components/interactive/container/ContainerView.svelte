<script lang="ts">
	import HeapRenderer from './HeapRenderer.svelte';
	import LinearRenderer from './LinearRenderer.svelte';
	import type { ContainerSpec, ContainerState } from './verdict';

	/**
	 * The one view the builder draws through. It picks the renderer by the state's
	 * kind, so a stack, a queue, and a deque get the linear row and a heap gets the
	 * array and the tree, and the builder never has to know which is which. Both
	 * renderers take the same props: the spec, the state, and what to light up.
	 */
	let {
		spec,
		state,
		focus = [],
	}: {
		spec: ContainerSpec;
		state: ContainerState;
		focus?: number[];
	} = $props();
</script>

{#if state.kind === 'heap' && spec.kind === 'heap'}
	<HeapRenderer {spec} data={state} {focus} />
{:else if state.kind !== 'heap'}
	<LinearRenderer kind={state.kind} items={state.items} {focus} />
{/if}
