<script lang="ts">
	import type { BinaryKind } from './verdict';
	import type { Layout } from './layout';

	/**
	 * The binary renderer: a search tree drawn as circles joined by edges. The
	 * horizontal position comes from the in-order layout, so a smaller key is
	 * always drawn left of a larger one, which is the rule the whole structure
	 * rests on. A red-black node is tinted by its colour; an AVL node carries its
	 * balance factor underneath. The `focus` lights the nodes the current step is
	 * touching. It is presentational; the builder above it owns the controls.
	 */
	let {
		layout,
		focus = [],
		kind,
		showBalance = false,
		label = '',
	}: {
		layout: Layout;
		focus?: string[];
		kind: BinaryKind;
		showBalance?: boolean;
		label?: string;
	} = $props();

	const GAPX = 56;
	const GAPY = 70;
	const R = 17;
	const PAD = 38;

	const width = $derived(PAD * 2 + Math.max(0, layout.columns - 1) * GAPX);
	const height = $derived(PAD * 2 + Math.max(0, layout.levels - 1) * GAPY);
	const pos = $derived(new Map(layout.nodes.map((n) => [n.id, { x: PAD + n.x * GAPX, y: PAD + n.y * GAPY }])));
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
				<line class="edge" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
			{/if}
		{/each}
		{#each layout.nodes as n (n.id)}
			{@const p = pos.get(n.id)}
			{#if p}
				<g>
					<circle
						class="node"
						class:red={kind === 'red-black' && n.color === 'red'}
						class:black={kind === 'red-black' && n.color === 'black'}
						class:focus={focusSet.has(n.id)}
						cx={p.x}
						cy={p.y}
						r={R}
					/>
					<text class="val" x={p.x} y={p.y + 4} text-anchor="middle">{n.label}</text>
					{#if showBalance}
						<text class="bf" x={p.x} y={p.y + R + 14} text-anchor="middle">{n.balance > 0 ? '+' : ''}{n.balance}</text>
					{/if}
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
	.node.black {
		fill: color-mix(in oklab, var(--chart-8) 24%, var(--die));
		stroke: var(--chart-8);
	}
	.node.red {
		fill: color-mix(in oklab, var(--copper) 28%, var(--die));
		stroke: var(--copper);
	}
	.node.focus {
		stroke: var(--signal);
		stroke-width: 3;
	}
	.val {
		font-family: var(--font-data);
		font-size: 13px;
		fill: var(--ink);
	}
	.bf {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
	.empty {
		margin: 0;
		padding: 1.2rem;
		text-align: center;
		font-size: 0.85rem;
		color: var(--steel);
	}
</style>
