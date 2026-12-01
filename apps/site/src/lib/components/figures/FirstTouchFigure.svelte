<script lang="ts">
	/**
	 * First touch, drawn two ways. On top, each thread initializes the half it will
	 * later process, so the pages land on the right node and every later access is
	 * local. Below, one thread initializes the whole buffer, so half the pages land
	 * on the far node and the other thread pays the remote tax on every access.
	 */
	const PAGES = 8;
	const W = 56;
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The page goes where it is first written</h3>
		<p class="lede">Which node owns each page is decided by the first write, not by who allocates or who reads it most.</p>
	</div>
	<svg
		viewBox="0 0 560 260"
		role="img"
		aria-label="Two buffer layouts: each thread first-touching its own half keeps every page local, while one thread touching all pages forces half the accesses to cross to the other node"
	>
		<!-- Good: split first touch -->
		<text class="panel" x="20" y="26">split: each thread touches its own half</text>
		{#each Array.from({ length: PAGES }, (_, i) => i) as i (i)}
			<rect class:local0={i < 4} class:local1={i >= 4} x={20 + i * W} y="38" width={W - 4} height="30" rx="3" />
			<text class="pg" x={20 + i * W + (W - 4) / 2} y="57" text-anchor="middle">{i}</text>
		{/each}
		<text class="note" x="20" y="92">thread on node 0 touched pages 0-3, thread on node 1 touched 4-7.</text>
		<text class="note ok" x="20" y="110">every later access is local to the node that owns the page.</text>

		<!-- Bad: single first touch -->
		<text class="panel" x="20" y="156">single: one thread touches the whole buffer</text>
		{#each Array.from({ length: PAGES }, (_, i) => i) as i (i)}
			<rect class="local0" x={20 + i * W} y="168" width={W - 4} height="30" rx="3" />
			<text class="pg" x={20 + i * W + (W - 4) / 2} y="187" text-anchor="middle">{i}</text>
		{/each}
		<text class="note" x="20" y="222">node 0 wrote every page, so every page lives on node 0.</text>
		<text class="note bad" x="20" y="240">the thread on node 1 now crosses the link on every access to pages 4-7.</text>
	</svg>
	<figcaption>
		Same buffer, same work, different placement. The split version places each page with the thread that will read it, so the buffer is local everywhere. The single-touch version places it all on one node and hands the other node a remote tax it never recovers.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1.1rem 0.7rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.4rem 0 0;
	}
	rect {
		stroke-width: 1.4;
	}
	.local0 {
		fill: color-mix(in oklab, var(--chart-2) 26%, var(--die));
		stroke: var(--chart-2);
	}
	.local1 {
		fill: color-mix(in oklab, var(--chart-4) 26%, var(--die));
		stroke: var(--chart-4);
	}
	.pg {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.panel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.note {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
	.note.ok {
		fill: var(--chart-4);
	}
	.note.bad {
		fill: var(--chart-7);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
