<script lang="ts">
	/**
	 * An array multiplier, drawn as long multiplication. Each row is the multiplicand
	 * gated by one multiplier bit, shifted left by that bit's position, and the rows
	 * are summed. That is all a hardware multiplier is: a grid of AND gates and a
	 * tree of adders, costing area that grows with the square of the width.
	 */
	const a = [0, 1, 2, 3];
	const b = [0, 1, 2, 3];
	const CW = 26;
	const X0 = 150;
	const Y0 = 40;
	const ROW = 30;

	const cellX = (row: number, j: number) => X0 + (row + j) * CW;
	const rowY = (row: number) => Y0 + row * ROW;
</script>

<figure class="schematic">
	<svg viewBox="0 0 400 230" role="img" aria-label="The partial products of a four bit by four bit array multiplier, shifted and summed">
		{#each b as bi}
			{#if bi > 0}
				<text class="op" x="132" y={rowY(bi) - 4}>+</text>
				<line class="rule" x1="150" y1={rowY(bi) - 10} x2={cellX(bi, 3) + CW} y2={rowY(bi) - 10} opacity="0" />
			{/if}
			<text class="rowlab" x="116" y={rowY(bi) + 18} text-anchor="end">A · b{bi}</text>
			{#each a as j}
				<rect class="cell" x={cellX(bi, j)} y={rowY(bi)} width={CW - 2} height="24" rx="3" />
				<text class="term" x={cellX(bi, j) + (CW - 2) / 2} y={rowY(bi) + 16}>a{j}b{bi}</text>
			{/each}
		{/each}

		<line class="rule" x1="150" y1={Y0 + 4 * ROW - 6} x2={X0 + 7 * CW + CW - 2} y2={Y0 + 4 * ROW - 6} />
		<text class="rowlab" x="116" y={Y0 + 4 * ROW + 20} text-anchor="end">product P</text>
		{#each Array.from({ length: 8 }, (_, k) => k) as k}
			<rect class="cell out" x={X0 + k * CW} y={Y0 + 4 * ROW} width={CW - 2} height="24" rx="3" />
			<text class="term out" x={X0 + k * CW + (CW - 2) / 2} y={Y0 + 4 * ROW + 16}>p{k}</text>
		{/each}
	</svg>
	<figcaption>
		Sixteen AND gates produce the partial products; the adder tree combines them. A wider operand
		means a bigger grid and a taller adder, so a multiplier costs about the square of the width in
		area and a log of the width in depth.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.8rem 1rem 0.6rem;
	}
	.schematic svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 30rem;
		margin: 0 auto;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
		text-align: center;
	}
	.cell {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.cell.out {
		fill: color-mix(in oklab, var(--signal) 12%, var(--die));
		stroke: var(--signal);
	}
	.term {
		font-family: var(--font-data);
		font-size: 8.5px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.term.out {
		fill: var(--signal);
		font-size: 10px;
	}
	.rowlab {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.op {
		font-family: var(--font-data);
		font-size: 14px;
		fill: var(--steel);
	}
	.rule {
		stroke: var(--steel);
		stroke-width: 1.4;
	}
</style>
