<script lang="ts">
	import { flip } from 'svelte/animate';
	import { fly } from 'svelte/transition';
	import { heapEdges, heapLayout } from './layout';
	import { prefersReducedMotion } from '../motion';
	import { isHeap, type HeapSpec, type HeapState } from './verdict';

	/**
	 * The heap renderer: the same heap drawn twice, as the array it is stored in and
	 * as the tree it stands for. The array row shows the packed layout with each
	 * index, and the tree shows the parent and child links, so the reader can see
	 * that index i has children 2i+1 and 2i+2. The `focus` lights the cells and nodes
	 * the current step is touching, which is how a sift up or a sift down reads.
	 *
	 * The array row keys each cell by the value's stable id, not by the index, so the
	 * two values a sift swaps slide past each other instead of being reprinted in the
	 * slots they land in.
	 */
	let { spec, data, focus = [] }: { spec: HeapSpec; data: HeapState; focus?: number[] } = $props();

	// How long a value takes to travel to its new slot, or to enter and leave.
	// Reduced motion cancels both, so the swap lands in place at once.
	const travelMs = prefersReducedMotion() ? 0 : 420;

	const focusSet = $derived(new Set(focus));
	const nodes = $derived(heapLayout(data.items.length));
	const edges = $derived(heapEdges(data.items.length));
	const byIndex = $derived(new Map(nodes.map((n) => [n.index, n])));

	const W = 640;
	const MARGIN = 40;
	const LEVEL_GAP = 76;
	const R = 22;
	const TOP = 30;

	const maxLevel = $derived(nodes.length ? Math.max(...nodes.map((n) => n.level)) : 0);
	const height = $derived(TOP + maxLevel * LEVEL_GAP + TOP);

	function px(n: { x: number }): number {
		return MARGIN + n.x * (W - 2 * MARGIN);
	}
	function py(n: { y: number }): number {
		return TOP + n.y * LEVEL_GAP;
	}

	const word = $derived(spec.order === 'min' ? 'minimum' : 'maximum');
	const holds = $derived(isHeap(data.items.map((it) => it.value), spec.order));
	const treeLabel = $derived(
		data.items.length
			? `Binary heap tree. The root is ${data.items[0]?.value}, the ${word}.`
			: 'Binary heap tree, empty.',
	);
</script>

<div class="heap">
	<div class="array" role="list" aria-label={`Heap array of ${data.items.length} values`}>
		{#if data.items.length === 0}
			<div class="cell empty" role="listitem" aria-label="Empty heap">empty</div>
		{:else}
			{#each data.items as item, i (item.id)}
				<div
					class="cell"
					class:focus={focusSet.has(i)}
					role="listitem"
					aria-label={`Index ${i}: ${item.value}`}
					animate:flip={{ duration: travelMs }}
					in:fly={{ y: 12, duration: travelMs }}
					out:fly={{ y: 12, duration: travelMs }}
				>
					<span class="value tabular">{item.value}</span>
					<span class="pos tabular">{i}</span>
				</div>
			{/each}
		{/if}
	</div>

	{#if nodes.length}
		<svg class="tree" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={treeLabel}>
			{#each edges as e (e.to)}
				{@const a = byIndex.get(e.from)}
				{@const b = byIndex.get(e.to)}
				{#if a && b}
					<line x1={px(a)} y1={py(a)} x2={px(b)} y2={py(b)} class="edge" />
				{/if}
			{/each}
			{#each nodes as n (n.index)}
				<g class:focus={focusSet.has(n.index)} class:root={n.index === 0}>
					<circle cx={px(n)} cy={py(n)} r={R} class="node" />
					<text x={px(n)} y={py(n)} class="label tabular">{data.items[n.index]?.value}</text>
				</g>
			{/each}
		</svg>
	{/if}

	<div class="meta">
		<span class="badge" class:ok={holds}>{holds ? 'heap property holds' : 'heap property broken'}</span>
		<span class="note">index i has children 2i+1 and 2i+2</span>
	</div>
</div>

<style>
	.heap {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.array {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.cell {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 2.6rem;
		height: 2.9rem;
		padding: 0 0.3rem;
		border: 1px solid color-mix(in oklab, var(--chart-3) 45%, var(--hairline-strong));
		border-radius: 7px;
		background: color-mix(in oklab, var(--chart-3) 10%, var(--die));
		transition:
			border-color var(--dur-1) var(--ease-standard),
			box-shadow var(--dur-1) var(--ease-standard);
	}
	.cell.empty {
		min-width: 5rem;
		border-style: dashed;
		border-color: var(--hairline-strong);
		background: var(--sunken);
		color: var(--steel);
		font-size: 0.78rem;
	}
	.cell.focus {
		border-color: var(--signal);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 28%, transparent);
	}
	.value {
		font-size: 0.95rem;
		color: var(--ink);
		line-height: 1;
	}
	.pos {
		position: absolute;
		bottom: 2px;
		font-size: 0.6rem;
		color: var(--steel);
	}

	.tree {
		width: 100%;
		max-width: 640px;
		height: auto;
		margin: 0 auto;
	}
	.edge {
		stroke: var(--hairline-strong);
		stroke-width: 1.5;
	}
	.node {
		fill: color-mix(in oklab, var(--chart-3) 12%, var(--die));
		stroke: color-mix(in oklab, var(--chart-3) 50%, var(--hairline-strong));
		stroke-width: 1.5;
		transition:
			stroke var(--dur-1) var(--ease-standard),
			fill var(--dur-1) var(--ease-standard);
	}
	.root .node {
		stroke: var(--signal);
	}
	g.focus .node {
		stroke: var(--signal);
		fill: color-mix(in oklab, var(--signal) 18%, var(--die));
	}
	.label {
		font-size: 15px;
		fill: var(--ink);
		text-anchor: middle;
		dominant-baseline: central;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
	.badge {
		font-family: var(--font-data);
		font-size: 0.66rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
		border: 1px solid var(--hairline-strong);
		color: var(--steel);
	}
	.badge.ok {
		border-color: color-mix(in oklab, var(--chart-4) 50%, var(--hairline));
		color: var(--chart-4);
	}
	.note {
		margin: 0;
		font-size: 0.76rem;
		color: var(--steel);
	}
</style>
