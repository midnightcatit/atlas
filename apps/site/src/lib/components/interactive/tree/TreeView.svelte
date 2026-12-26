<script lang="ts">
	import BinaryRenderer from './BinaryRenderer.svelte';
	import BTreeRenderer from './BTreeRenderer.svelte';
	import { layout } from './layout';
	import { describeTree } from './model';
	import type { TreeSpec, TreeState } from './verdict';

	/**
	 * The one view the builder draws through. It picks the renderer by the state's
	 * kind, so a binary tree gets circles and a B-tree gets key cells, and the
	 * builder never has to know which is which. Both renderers take the same props:
	 * the layout, what to light up, and a text description for a reader who cannot
	 * see the drawing.
	 */
	let { spec, state, focus = [] }: { spec: TreeSpec; state: TreeState; focus?: string[] } = $props();

	const laid = $derived(layout(state));
	const label = $derived(describeTree(state));
</script>

{#if state.kind === 'btree'}
	<BTreeRenderer layout={laid} {focus} {label} />
{:else}
	<BinaryRenderer layout={laid} {focus} kind={state.kind} showBalance={state.kind === 'avl'} {label} />
{/if}
