<script lang="ts">
	/**
	 * Eight bits read two ways. The same pattern is an unsigned byte or a two's
	 * complement byte, and the high bit is the whole difference. Flip bits and watch
	 * the signed value jump at the sign boundary, which is where overflow lives.
	 */
	let bits = $state([0, 0, 0, 0, 0, 0, 1, 1]); // 3

	const unsigned = $derived(bits.reduce((a, b) => a * 2 + b, 0));
	const signed = $derived(unsigned >= 128 ? unsigned - 256 : unsigned);
	const hex = $derived(unsigned.toString(16).toUpperCase().padStart(2, '0'));
	const pos = $derived(((signed + 128) / 255) * 100);

	function toggle(i: number) {
		bits = bits.map((b, j) => (j === i ? b ^ 1 : b));
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>Two's complement, eight bits</h3>
		</div>
		<button type="button" class="reset" onclick={() => (bits = [0, 0, 0, 0, 0, 0, 0, 0])}>
			Clear
		</button>
	</div>

	<p class="hint">
		Flip the bits. The pattern is one number read as unsigned and another read as two's complement.
		The high bit carries the sign, so setting it subtracts 256.
	</p>

	<div class="bits" role="group" aria-label="eight bits, most significant first">
		{#each bits as b, i (i)}
			<button
				type="button"
				class="bit"
				class:on={b === 1}
				class:sign={i === 0}
				aria-label={`bit ${7 - i}: ${b}`}
				onclick={() => toggle(i)}
			>
				{b}
			</button>
		{/each}
	</div>

	<div class="readouts">
		<div><span class="eyebrow">Unsigned</span><b class="tabular">{unsigned}</b></div>
		<div><span class="eyebrow">Signed</span><b class="tabular">{signed}</b></div>
		<div><span class="eyebrow">Hex</span><b class="tabular">0x{hex}</b></div>
	</div>

	<div class="line">
		<div class="track"><span class="marker" style={`left: ${pos}%`}></span></div>
		<div class="axis"><span>-128</span><span>0</span><span>127</span></div>
	</div>
</div>

<style>
	.lab {
		padding: 1.2rem 1.3rem 1.4rem;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.reset {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		color: var(--steel);
		background: none;
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.hint {
		margin: 0.7rem 0 1.1rem;
		font-size: 0.85rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.bits {
		display: flex;
		gap: 4px;
	}
	.bit {
		flex: 1;
		min-width: 2rem;
		padding: 0.6rem 0;
		border: 1px solid var(--hairline);
		border-radius: 6px;
		background: var(--sunken);
		color: var(--steel);
		font-family: var(--font-data);
		font-size: 1.2rem;
		cursor: pointer;
	}
	.bit.on {
		background: var(--wash);
		border-color: var(--signal);
		color: var(--ink);
	}
	.bit.sign {
		border-color: var(--copper);
	}
	.bit.sign.on {
		background: color-mix(in oklab, var(--copper) 16%, var(--die));
		border-color: var(--copper);
	}
	.readouts {
		display: flex;
		gap: 1.6rem;
		margin: 1.1rem 0;
	}
	.readouts div {
		display: flex;
		flex-direction: column;
	}
	.readouts b {
		font-size: 1.5rem;
		line-height: 1.1;
		color: var(--ink);
	}
	.line {
		margin-top: 0.4rem;
	}
	.track {
		position: relative;
		height: 8px;
		border-radius: 999px;
		background: linear-gradient(90deg, var(--copper), var(--hairline), var(--signal));
	}
	.marker {
		position: absolute;
		top: 50%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: var(--ink);
		border: 2px solid var(--die);
		transform: translateY(-50%);
		transition: left 0.15s ease;
	}
	.axis {
		display: flex;
		justify-content: space-between;
		margin-top: 0.35rem;
		font-family: var(--font-data);
		font-size: 0.7rem;
		color: var(--steel);
	}
</style>
