<script lang="ts">
	/**
	 * A fixed-point word, Q7.8: one sign bit, seven integer bits, eight fractional
	 * bits, sixteen in total. The weights above and below each cell are the whole
	 * idea: the binary point is a convention, not a bit, so where you put it sets
	 * the range and the resolution.
	 */
	const weights = ['-2⁷', '2⁶', '2⁵', '2⁴', '2³', '2²', '2¹', '2⁰', '2⁻¹', '2⁻²', '2⁻³', '2⁻⁴', '2⁻⁵', '2⁻⁶', '2⁻⁷', '2⁻⁸'];
	const example = ['0', '0', '0', '0', '0', '0', '1', '1', '1', '0', '0', '0', '0', '0', '0', '0'];
</script>

<figure class="schematic">
	<div class="labels">
		<span class="eyebrow">sign · integer (7 bits)</span>
		<span class="eyebrow">fraction (8 bits)</span>
	</div>
	<svg viewBox="0 0 620 130" role="img" aria-label="A sixteen bit fixed-point word split into integer and fractional bits">
		{#each weights as w, i (i)}
			{@const x = 24 + i * 37}
			<text class="weight" x={x + 15} y="20">{w}</text>
			<rect class="cell" class:sign={i === 0} class:frac={i >= 8} x={x} y="32" width="30" height="30" rx="4" />
			<text class="bit" x={x + 15} y="53">{example[i]}</text>
			{#if i === 8}
				<circle class="point" cx={x - 3.5} cy="47" r="2.5" />
			{/if}
		{/each}
	</svg>
	<figcaption>
		Q7.8 here: the value is -2⁷ through 2⁷ - 2⁻⁸, with a resolution of 2⁻⁸. Move the point right for
		range, left for precision. Integer and fraction are the same bits, read with different weights.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1rem 0.6rem;
	}
	.labels {
		display: flex;
		justify-content: space-between;
		max-width: 40rem;
		margin: 0 auto 0.4rem;
	}
	.schematic svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 40rem;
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
		stroke-width: 1.4;
	}
	.cell.sign {
		fill: color-mix(in oklab, var(--copper) 14%, var(--die));
		stroke: var(--copper);
	}
	.cell.frac {
		fill: color-mix(in oklab, var(--signal) 12%, var(--die));
	}
	.bit {
		font-family: var(--font-data);
		font-size: 14px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.weight {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.point {
		fill: var(--ink);
	}
</style>
