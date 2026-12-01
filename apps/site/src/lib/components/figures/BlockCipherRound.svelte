<script lang="ts">
	/**
	 * One round of AES, drawn as a pipeline. The 16-byte block is a 4 by 4 grid of
	 * bytes. A round substitutes each byte, shifts the rows of the grid, mixes the
	 * columns so every output byte depends on four input bytes, and XORs in a round
	 * key. Repeating this a fixed number of times, with a different round key each
	 * time, is what spreads one changed bit across the whole block.
	 */
	const cell = 22;
	const cells = Array.from({ length: 16 }, (_, i) => ({ r: Math.floor(i / 4), c: i % 4 }));
	const grid = (ox: number, oy: number) =>
		cells.map((x) => ({ x: ox + x.c * cell, y: oy + x.r * cell }));
	const left = grid(20, 66);
	const right = grid(566, 66);
	const stages = [
		{ x: 150, w: 86, name: 'SubBytes', sub: 'per-byte s-box' },
		{ x: 252, w: 86, name: 'ShiftRows', sub: 'rotate rows' },
		{ x: 354, w: 96, name: 'MixColumns', sub: 'spread across' },
		{ x: 466, w: 86, name: 'AddRoundKey', sub: 'XOR the key' },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>One AES round, four moves</h3>
		<p class="lede">
			Substitute, shift, mix, and add the key. The byte grid is the state; AES-128 runs ten of
			these rounds with a different round key each time.
		</p>
	</div>
	<svg viewBox="0 0 700 230" role="img" aria-label="A 4 by 4 byte grid passing through SubBytes, ShiftRows, MixColumns, and AddRoundKey into a new grid, with a round key feeding the last step">
		<text class="cap" x="20" y="56">state, 16 bytes</text>
		{#each left as c, i (i)}
			<rect class="cell" x={c.x} y={c.y} width={cell} height={cell} />
		{/each}
		<text class="cap" x="566" y="56">next state</text>
		{#each right as c, i (i)}
			<rect class="cell out" x={c.x} y={c.y} width={cell} height={cell} />
		{/each}

		{#each stages as s (s.name)}
			<rect class="stage" x={s.x} y="78" width={s.w} height="70" rx="6" />
			<text class="sname" x={s.x + s.w / 2} y="106">{s.name}</text>
			<text class="ssub" x={s.x + s.w / 2} y="126">{s.sub}</text>
		{/each}

		<path class="flow" d="M124 113 L150 113" />
		<path class="flow" d="M236 113 L252 113" />
		<path class="flow" d="M338 113 L354 113" />
		<path class="flow" d="M450 113 L466 113" />
		<path class="flow" d="M552 113 L566 113" />

		<rect class="stage key" x="466" y="176" width="86" height="34" rx="6" />
		<text class="sname" x="509" y="197">round key</text>
		<path class="key-flow" d="M509 176 L509 148" />
		<text class="cap" x="20" y="196">every byte of the grid is changed by every round, so one flipped input bit flips about half the output bits</text>
	</svg>
	<figcaption>
		SubBytes is the only nonlinear step, a lookup table that makes the whole round hard to invert in
		closed form. ShiftRows and MixColumns spread a single byte across the grid so that changing one
		input byte changes many output bytes after a few rounds. AddRoundKey folds in the key. The
		operations are cheap and reversible given the key, which is what lets the same round both encrypt
		and, run in reverse with the round keys in reverse order, decrypt.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.8rem;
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
		margin: 0.7rem auto 0;
	}
	.cell {
		fill: color-mix(in oklab, var(--chart-1) 20%, var(--die));
		stroke: var(--die);
		stroke-width: 1.5;
	}
	.cell.out {
		fill: color-mix(in oklab, var(--chart-5) 26%, var(--die));
		stroke: var(--die);
		stroke-width: 1.5;
	}
	.stage {
		fill: color-mix(in oklab, var(--chart-8) 30%, var(--die));
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.stage.key {
		fill: color-mix(in oklab, var(--copper) 26%, var(--die));
	}
	.sname {
		font-family: var(--font-display);
		font-size: 11.5px;
		font-weight: 600;
		fill: var(--ink);
		text-anchor: middle;
	}
	.ssub {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.flow {
		stroke: var(--steel);
		stroke-width: 1.6;
		fill: none;
		marker-end: none;
	}
	.key-flow {
		stroke: var(--copper);
		stroke-width: 1.6;
		fill: none;
	}
	.cap {
		font-family: var(--font-body);
		font-size: 10.5px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
