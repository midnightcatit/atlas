<script lang="ts">
	/**
	 * A fixed-block memory pool. One arena is carved into equal blocks at startup,
	 * and a free list threads the unused ones together as a stack. Allocating pops a
	 * block; freeing pushes it back. No general allocator, no lock on the fast path,
	 * and a hard ceiling on how many blocks exist, so the pool signals exhaustion
	 * instead of growing and faulting.
	 */
	const BLOCKS = 8;
	const W = 58;
	const free = [5, 6, 7];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>One arena, a free list, a pointer bump</h3>
		<p class="lede">Blocks handed out and returned as a stack, so allocation on the hot path is a pop and free is a push.</p>
	</div>
	<svg
		viewBox="0 0 560 220"
		role="img"
		aria-label="An arena of eight fixed blocks with blocks 0 to 4 in use and 5 to 7 on a free list stack, showing that allocation pops a block and free pushes one back"
	>
		<text class="panel" x="20" y="26">arena, carved once at startup</text>
		{#each Array.from({ length: BLOCKS }, (_, i) => i) as i (i)}
			<rect class:used={i < 5} class:free={i >= 5} x={20 + i * W} y="38" width={W - 4} height="34" rx="3" />
			<text class="cell" x={20 + i * W + (W - 4) / 2} y="60" text-anchor="middle">{i}</text>
		{/each}

		<line class="divider" x1="20" y1="104" x2="540" y2="104" />

		<text class="panel" x="20" y="132">free list, a stack of unused blocks</text>
		{#each free as id, k (id)}
			<rect class="free" x="20" y={146 + k * 22} width="120" height="18" rx="3" />
			<text class="cell" x="80" y={159 + k * 22} text-anchor="middle">block {id}</text>
		{/each}
		<text class="op" x="170" y="160">alloc: pop the top block</text>
		<text class="op" x="170" y="182">free: push a block back</text>
		<text class="op note" x="170" y="206">empty list means the pool is exhausted, not out of memory</text>
	</svg>
	<figcaption>
		The pool trades flexibility for predictability. It cannot serve a size it was not built for, and it cannot grow, but in return every allocation is a pointer read and write with no lock and no kernel call, which is exactly what a trading loop needs.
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
	.used {
		fill: color-mix(in oklab, var(--copper) 22%, var(--die));
		stroke: var(--copper);
	}
	.free {
		fill: color-mix(in oklab, var(--chart-4) 22%, var(--die));
		stroke: var(--chart-4);
	}
	.cell {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.panel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.divider {
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.op {
		font-family: var(--font-body);
		font-size: 11.5px;
		fill: var(--ink);
	}
	.op.note {
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
