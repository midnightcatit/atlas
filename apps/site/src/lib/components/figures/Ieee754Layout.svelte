<script lang="ts">
	/**
	 * The bits of an IEEE 754 number, drawn to scale. A double is one sign bit,
	 * eleven exponent bits, and fifty-two fraction bits; the leading one of the
	 * significand is implicit, which is why 52 stored bits give 53 bits of
	 * precision. Single precision is the same shape, smaller.
	 */
	const TOTAL = 640;
	const rows = [
		{
			name: 'double, binary64',
			sub: 'bias 1023, about 16 decimal digits, epsilon 2^-52',
			sign: 1,
			exp: 11,
			frac: 52,
			total: 64,
		},
		{
			name: 'single, binary32',
			sub: 'bias 127, about 7 decimal digits, epsilon 2^-23',
			sign: 1,
			exp: 8,
			frac: 23,
			total: 32,
		},
	].map((r) => {
		const w = (n: number) => (n / r.total) * TOTAL;
		const signW = w(r.sign);
		const expW = w(r.exp);
		const fracW = w(r.frac);
		return { ...r, signW, expW, fracW };
	});
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Three fields, one number</h3>
		<p class="lede">
			Sign, exponent, and fraction, drawn to scale for a double and a single. The implicit leading
			one is not a field.
		</p>
	</div>
	<svg
		viewBox="0 0 660 200"
		role="img"
		aria-label="Two bit layouts: a 64-bit double with a 1-bit sign, 11-bit exponent and 52-bit fraction, and a 32-bit single with a 1-bit sign, 8-bit exponent and 23-bit fraction"
	>
		{#each rows as r, i (r.name)}
			{@const y = 40 + i * 78}
			<text class="rname" x="8" y={y - 10}>{r.name}</text>
			<text class="rsub" x="8" y={y + 4}>{r.sub}</text>
			<g transform={`translate(8, ${y + 12})`}>
				<rect class="cell sign" x="0" y="0" width={r.signW} height="34" />
				<rect class="cell exp" x={r.signW} y="0" width={r.expW} height="34" />
				<rect class="cell frac" x={r.signW + r.expW} y="0" width={r.fracW} height="34" />
				<text class="flabel" x={r.signW / 2} y={-6}>s</text>
				<text class="flabel" x={r.signW + r.expW / 2} y={-6}>exponent</text>
				<text class="flabel" x={r.signW + r.expW + r.fracW / 2} y={-6}>fraction (significand)</text>
				<text class="fbits" x={r.signW + r.expW / 2} y="22">{r.exp} bits</text>
				<text class="fbits" x={r.signW + r.expW + r.fracW / 2} y="22">{r.frac} bits</text>
			</g>
		{/each}
	</svg>
	<figcaption>
		The exponent is stored with a bias so it is always unsigned: the hardware adds the bias on write
		and subtracts it on read. The fraction holds the digits after the binary point of a value between
		1 and 2, and the leading 1 is understood. Numbers whose exponent is all zeros are subnormal, and an
		exponent of all ones is an infinity or a NaN.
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
		max-width: 40rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.6rem auto 0;
	}
	.cell {
		stroke: var(--die);
		stroke-width: 2;
	}
	.cell.sign {
		fill: color-mix(in oklab, var(--copper) 55%, var(--die));
	}
	.cell.exp {
		fill: color-mix(in oklab, var(--chart-3) 45%, var(--die));
	}
	.cell.frac {
		fill: color-mix(in oklab, var(--chart-1) 30%, var(--die));
	}
	.rname {
		font-family: var(--font-display);
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.rsub {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--steel);
	}
	.flabel {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
	}
	.fbits {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
		text-anchor: middle;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
