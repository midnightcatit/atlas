<script lang="ts">
	/**
	 * False sharing, drawn two ways. On top, the write and read cursors share one
	 * 64-byte cache line, so each thread's store invalidates the line in the other
	 * core's cache and the line bounces back and forth. Below, each cursor is
	 * padded out to its own line, so the two cores never touch the same line and
	 * the contention disappears.
	 */
	const CELL = 62;
	const bytes = Array.from({ length: 8 }, (_, i) => i);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The line is the unit of contention</h3>
		<p class="lede">Two cursors on one cache line fight; the same two cursors on separate lines do not.</p>
	</div>
	<svg
		viewBox="0 0 560 300"
		role="img"
		aria-label="Two cache lines compared: one holding both cursors so they contend, and two lines each padded so the cursors do not share a line"
	>
		<!-- Shared line -->
		<text class="panel" x="20" y="26">shared line: every store invalidates the other core</text>
		<rect class="line" x="20" y="40" width={CELL * 8} height="34" rx="4" />
		{#each bytes as b (b)}
			<line class="div" x1={20 + b * CELL} y1="40" x2={20 + b * CELL} y2="74" />
		{/each}
		<rect class="hot" x="20" y="40" width={CELL} height="34" rx="4" />
		<text class="cell" x={20 + CELL / 2} y="62" text-anchor="middle">write</text>
		<rect class="hot" x={20 + CELL} y="40" width={CELL} height="34" rx="4" />
		<text class="cell" x={20 + CELL * 1.5} y="62" text-anchor="middle">read</text>
		<text class="bytes" x={20 + CELL * 6} y="62" text-anchor="middle">64 bytes, one line</text>

		<!-- Padded lines -->
		<text class="panel" x="20" y="150">padded: each cursor owns a line</text>
		<rect class="line" x="20" y="164" width={CELL * 8} height="34" rx="4" />
		{#each bytes as b (b)}
			<line class="div" x1={20 + b * CELL} y1="164" x2={20 + b * CELL} y2="198" />
		{/each}
		<rect class="cold" x="20" y="164" width={CELL} height="34" rx="4" />
		<text class="cell" x={20 + CELL / 2} y="186" text-anchor="middle">write</text>

		<rect class="line" x="20" y="222" width={CELL * 8} height="34" rx="4" />
		{#each bytes as b (b)}
			<line class="div" x1={20 + b * CELL} y1="222" x2={20 + b * CELL} y2="256" />
		{/each}
		<rect class="cold" x="20" y="222" width={CELL} height="34" rx="4" />
		<text class="cell" x={20 + CELL / 2} y="244" text-anchor="middle">read</text>
		<text class="bytes" x={20 + CELL * 6} y="244" text-anchor="middle">56 bytes wasted, contention gone</text>
	</svg>
	<figcaption>
		Coherence works at cache-line granularity, so two words in one line behave like one shared word. Padding each hot cursor to its own 64-byte line costs 56 bytes of memory and buys back the multi-core speed the contention was stealing.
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
		max-width: 40rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.4rem 0 0;
	}
	.line {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.3;
	}
	.div {
		stroke: var(--hairline);
		stroke-width: 0.8;
	}
	.hot {
		fill: color-mix(in oklab, var(--chart-7) 30%, var(--die));
		stroke: var(--chart-7);
		stroke-width: 1.6;
	}
	.cold {
		fill: color-mix(in oklab, var(--chart-4) 24%, var(--die));
		stroke: var(--chart-4);
		stroke-width: 1.6;
	}
	.cell {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.bytes {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--steel);
	}
	.panel {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
