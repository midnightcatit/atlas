<script lang="ts">
	import type { Layout } from './layout';

	/**
	 * The B-tree renderer: each node is a box of sorted key cells, and the edges
	 * fan from the node down to the children it points at. The cells are the point
	 * of a B-tree, so they are drawn as separate slots, which is why one node read
	 * can answer several comparisons. The `focus` lights the nodes the current
	 * step is touching.
	 */
	let { layout, focus = [], label = '' }: { layout: Layout; focus?: string[]; label?: string } = $props();

	const GAPX = 52;
	const GAPY = 76;
	const CELL = 30;
	const H = 34;

	const nodeW = (keys: number[]) => Math.max(CELL, keys.length * CELL);
	const padX = $derived(Math.max(40, ...layout.nodes.map((n) => nodeW(n.keys ?? []) / 2 + 8)));
	const padY = 34;
	const width = $derived(padX * 2 + Math.max(0, layout.columns - 1) * GAPX);
	const height = $derived(padY * 2 + Math.max(0, layout.levels - 1) * GAPY);
	const pos = $derived(new Map(layout.nodes.map((n) => [n.id, { x: padX + n.x * GAPX, y: padY + n.y * GAPY }])));
	const focusSet = $derived(new Set(focus));
</script>

{#if layout.nodes.length === 0}
	<p class="empty">The tree is empty.</p>
{:else}
	<svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} class="tree" style={`max-width:${width}px`}>
		{#each layout.edges as e (e.from + '-' + e.to)}
			{@const a = pos.get(e.from)}
			{@const b = pos.get(e.to)}
			{#if a && b}
				<line class="edge" x1={a.x} y1={a.y + H / 2} x2={b.x} y2={b.y - H / 2} />
			{/if}
		{/each}
		{#each layout.nodes as n (n.id)}
			{@const p = pos.get(n.id)}
			{#if p}
				{@const w = nodeW(n.keys ?? [])}
				<g>
					<rect
						class="node"
						class:leaf={n.leaf}
						class:focus={focusSet.has(n.id)}
						x={p.x - w / 2}
						y={p.y - H / 2}
						width={w}
						height={H}
						rx="6"
					/>
					{#each n.keys ?? [] as k, i (i)}
						{#if i > 0}
							<line class="sep" x1={p.x - w / 2 + i * CELL} y1={p.y - H / 2 + 4} x2={p.x - w / 2 + i * CELL} y2={p.y + H / 2 - 4} />
						{/if}
						<text class="key" x={p.x - w / 2 + i * CELL + CELL / 2} y={p.y + 4} text-anchor="middle">{k}</text>
					{/each}
				</g>
			{/if}
		{/each}
	</svg>
{/if}

<style>
	.tree {
		display: block;
		width: 100%;
		height: auto;
		margin: 0 auto;
	}
	.edge {
		stroke: var(--steel);
		stroke-width: 1.2;
	}
	.node {
		fill: color-mix(in oklab, var(--signal) 14%, var(--die));
		stroke: var(--signal);
		stroke-width: 1.4;
		transition:
			stroke var(--dur-1) var(--ease-standard),
			fill var(--dur-1) var(--ease-standard);
	}
	.node.leaf {
		fill: color-mix(in oklab, var(--chart-1) 14%, var(--die));
	}
	.node.focus {
		stroke: var(--copper);
		stroke-width: 3;
	}
	.sep {
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.key {
		font-family: var(--font-data);
		font-size: 13px;
		fill: var(--ink);
	}
	.empty {
		margin: 0;
		padding: 1.2rem;
		text-align: center;
		font-size: 0.85rem;
		color: var(--steel);
	}
</style>
