<script lang="ts">
	/**
	 * The avalanche effect, in the shape of one AES round. A substitution, a row
	 * shift, a column mix, and a round-key XOR are applied for a chosen number of
	 * rounds. Flip one bit of the plaintext and watch how many ciphertext bits move:
	 * one round barely disturbs the block, a few rounds spread the change past half
	 * the 128 bits, which is what makes the cipher look random.
	 *
	 * The round is the lab's toy, not the real AES s-box or key schedule.
	 */
	const SBOX = [0xc, 5, 6, 0xb, 9, 0, 0xa, 0xd, 3, 0xe, 0xf, 8, 4, 7, 1, 2];

	const sboxByte = (x: number) => (SBOX[(x >> 4) & 0xf]! << 4) | SBOX[x & 0xf]!;
	const subBytes = (s: number[]) => s.map(sboxByte);

	function shiftRows(s: number[]): number[] {
		const out = Array(16).fill(0);
		for (let r = 0; r < 4; r++)
			for (let c = 0; c < 4; c++) out[r * 4 + c] = s[r * 4 + ((c + r) % 4)];
		return out;
	}

	function mixColumns(s: number[]): number[] {
		const out = Array(16).fill(0);
		for (let c = 0; c < 4; c++) {
			const b0 = s[c]!,
				b1 = s[4 + c]!,
				b2 = s[8 + c]!,
				b3 = s[12 + c]!;
			const a = b0 ^ b1;
			const b = b2 ^ b3;
			out[c] = b0 ^ b;
			out[4 + c] = b1 ^ b;
			out[8 + c] = b2 ^ a;
			out[12 + c] = b3 ^ a;
		}
		return out;
	}

	const roundKey = (key: number[], r: number) => {
		const k = r % 16;
		return key.slice(k).concat(key.slice(0, k));
	};

	function encryptBlock(block: number[], key: number[], rounds: number): number[] {
		let state = block.slice();
		for (let r = 0; r < rounds; r++) {
			state = subBytes(state);
			state = shiftRows(state);
			state = mixColumns(state);
			const rk = roundKey(key, r);
			state = state.map((b, i) => b ^ rk[i]!);
		}
		return state;
	}

	const popcount = (x: number) => {
		let n = 0;
		while (x) {
			n += x & 1;
			x >>= 1;
		}
		return n;
	};

	const bitDiff = (a: number[], b: number[]) =>
		a.reduce((sum, x, i) => sum + popcount(x ^ b[i]!), 0);

	const hex = (bytes: number[]) => bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');

	const KEY = Array.from({ length: 16 }, (_, i) => i);
	const base = Array(16).fill(0);

	let byte = $state(0);
	let bit = $state(0);
	let rounds = $state(6);

	const flipped = $derived.by(() => {
		const f = base.slice();
		f[byte] = f[byte]! ^ (1 << bit);
		return f;
	});
	const ctBase = $derived(encryptBlock(base, KEY, rounds));
	const ctFlipped = $derived(encryptBlock(flipped, KEY, rounds));
	const diff = $derived(bitDiff(ctBase, ctFlipped));
	const perRound = $derived(
		Array.from({ length: 6 }, (_, i) =>
			bitDiff(encryptBlock(base, KEY, i + 1), encryptBlock(flipped, KEY, i + 1)),
		),
	);

	const W = 560;
	const H = 150;
	const PADB = 26;
	const BAR = 60;
	const GAP = 26;
	const X0 = 40;
	const maxBits = 128;
	const barH = (v: number) => ((H - PADB - 24) * v) / maxBits;

	function reset() {
		byte = 0;
		bit = 0;
		rounds = 6;
	}
</script>

<figure class="interactive">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Watch one flipped bit spread</h3>
		<p class="lede">
			Flip one bit of the plaintext and step through the rounds. The count is how many of the 128
			ciphertext bits differ from the unflipped block; past a few rounds it settles near half, which
			is what a good cipher looks like.
		</p>
	</div>

	<div class="controls">
		<label>
			<span>byte</span>
			<input type="range" min="0" max="15" step="1" bind:value={byte} />
			<output class="tabular">{byte}</output>
		</label>
		<label>
			<span>bit</span>
			<input type="range" min="0" max="7" step="1" bind:value={bit} />
			<output class="tabular">{bit}</output>
		</label>
		<label>
			<span>rounds</span>
			<input type="range" min="1" max="6" step="1" bind:value={rounds} />
			<output class="tabular">{rounds}</output>
		</label>
		<button type="button" class="reset" onclick={reset}>Reset</button>
	</div>

	<svg
		viewBox={`0 0 ${W} ${H}`}
		role="img"
		aria-label="Differing ciphertext bits after each number of rounds"
	>
		<line class="axis" x1={X0 - 8} y1={H - PADB} x2={W - 10} y2={H - PADB} />
		<line class="half" x1={X0 - 8} y1={H - PADB - barH(64)} x2={W - 10} y2={H - PADB - barH(64)} />
		<text class="half-lbl" x={W - 12} y={H - PADB - barH(64) - 3} text-anchor="end"
			>64 bits, half the block</text
		>
		{#each perRound as v, i (i)}
			{@const x = X0 + i * (BAR + GAP)}
			{@const h = barH(v)}
			<rect
				class:solid={i < rounds}
				class="bar"
				{x}
				y={H - PADB - h}
				width={BAR}
				height={h}
				rx="3"
			/>
			<text class="bar-val" x={x + BAR / 2} y={H - PADB - h - 4} text-anchor="middle">{v}</text>
			<text class="rd" x={x + BAR / 2} y={H - PADB + 15} text-anchor="middle">{i + 1}</text>
		{/each}
	</svg>

	<div class="blocks" aria-live="polite">
		<p><span class="lbl">plain</span><span class="mono">{hex(base)}</span></p>
		<p><span class="lbl">flipped</span><span class="mono">{hex(flipped)}</span></p>
		<p><span class="lbl">cipher</span><span class="mono">{hex(ctBase)}</span></p>
		<p><span class="lbl">cipher</span><span class="mono">{hex(ctFlipped)}</span></p>
	</div>

	<p class="readout" aria-live="polite">
		At {rounds}
		{rounds === 1 ? 'round' : 'rounds'}, <b class="tabular">{diff}</b> of 128 ciphertext bits differ.
	</p>

	<figcaption>
		One round barely moves the block, because the flip only reaches a few bytes of the state. The
		column mix is what carries it sideways from round to round, so by six rounds a single flipped
		bit has touched more than half the block. That spread, the avalanche, is why the ciphertext
		looks unrelated to the plaintext.
	</figcaption>
</figure>

<style>
	.interactive {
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
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.9rem;
		margin-bottom: 0.9rem;
	}
	.controls label {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.controls span {
		font-family: var(--font-data);
		font-size: var(--t--1);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.controls input {
		width: 7rem;
		accent-color: var(--signal);
	}
	.controls output {
		min-width: 1.2rem;
		font-size: 0.85rem;
		color: var(--ink);
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.axis {
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.half {
		stroke: var(--hairline-strong);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.half-lbl,
	.rd,
	.bar-val {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.bar {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.bar.solid {
		fill: var(--chart-3);
		stroke: var(--chart-3);
	}
	.blocks {
		display: grid;
		gap: 0.15rem;
		margin-top: 0.7rem;
	}
	.blocks p {
		display: flex;
		gap: 0.6rem;
		margin: 0;
	}
	.lbl {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
		min-width: 4rem;
	}
	.mono {
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--ink);
		word-break: break-all;
	}
	.readout {
		margin: 0.7rem 0 0;
		font-size: 0.86rem;
		color: var(--ink);
	}
	.readout b {
		color: var(--signal);
	}
	figcaption {
		margin-top: 0.8rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
