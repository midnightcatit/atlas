<script lang="ts">
	/**
	 * Three ways to put bits on a wire. NRZ holds the level for the whole bit, which
	 * is simple but has no edge in a long run of ones or zeros, so the receiver's
	 * clock drifts. Manchester guarantees a transition in every bit, which makes the
	 * clock easy to recover at the cost of double the bandwidth. A block code such as
	 * 4B/5B maps four data bits to five code bits chosen to avoid long runs. The paths
	 * are computed from the bit pattern, so the drawing is the encoding rule.
	 */
	const W = 720;
	const PAD = 30;
	const bits = [1, 0, 1, 1, 0, 0, 1, 0];
	const B = (W - 2 * PAD) / bits.length;
	const NRZ_HI = 34;
	const NRZ_LO = 58;
	const MAN_HI = 108;
	const MAN_LO = 132;

	function nrz(): string {
		let d = '';
		bits.forEach((b, i) => {
			const x0 = PAD + i * B;
			const y = b ? NRZ_HI : NRZ_LO;
			d += `${i === 0 ? 'M' : 'L'}${x0} ${y} L${x0 + B} ${y} `;
		});
		return d;
	}

	function manchester(): string {
		let d = '';
		bits.forEach((b, i) => {
			const x0 = PAD + i * B;
			const xm = x0 + B / 2;
			// bit 1 is high then low, bit 0 is low then high.
			const a = b ? MAN_HI : MAN_LO;
			const c = b ? MAN_LO : MAN_HI;
			d += `${i === 0 ? 'M' : 'L'}${x0} ${a} L${xm} ${a} L${xm} ${c} L${x0 + B} ${c} `;
		});
		return d;
	}

	const nrzPath = nrz();
	const manPath = manchester();
</script>

<figure class="code">
	<div class="head">
		<p class="eyebrow">Line coding</p>
		<h3>Bits are not voltages</h3>
		<p class="lede">
			The pattern 1 0 1 1 0 0 1 0 sent two ways. The job of a line code is to give the receiver
			edges to lock onto and to keep the average level near zero so the link does not drift.
		</p>
	</div>

	<svg viewBox="0 0 {W} 200" role="img" aria-label="NRZ and Manchester waveforms for the same bit pattern">
		{#each bits as b, i (i)}
			<text x={PAD + i * B + B / 2} y="16" text-anchor="middle" class="bit">{b}</text>
			<line x1={PAD + i * B} y1="22" x2={PAD + i * B} y2="150" stroke="var(--hairline)" />
		{/each}
		<line x1={PAD + bits.length * B} y1="22" x2={PAD + bits.length * B} y2="150" stroke="var(--hairline)" />

		<text x={PAD} y={NRZ_HI - 6} class="cap">NRZ</text>
		<path d={nrzPath} fill="none" stroke="var(--signal)" stroke-width="2" />

		<text x={PAD} y={MAN_HI - 6} class="cap">Manchester</text>
		<path d={manPath} fill="none" stroke="var(--copper)" stroke-width="2" />

		<text x={PAD} y="176" class="cap">NRZ runs four identical bits here, so the clock has no edge.</text>
		<text x={PAD} y="192" class="cap">Manchester puts an edge in every bit, at twice the bandwidth.</text>
	</svg>

	<figcaption>
		The edge is the point. A receiver recovers its clock from the transitions in the signal, so a
		long run with no edge lets the clock drift and the samples land in the wrong place. Manchester
		pays for that in bandwidth, and the block codes that replaced it pay in a fixed fraction of
		extra bits instead.
	</figcaption>
</figure>

<style>
	.code {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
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
		width: 100%;
		height: auto;
		margin-top: 0.7rem;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	.bit {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
