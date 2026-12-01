<script lang="ts">
	import { minimize } from '$lib/viz/boolean';

	/**
	 * A four-variable Karnaugh map. Click a cell to cycle it through 0, 1, and a
	 * don't-care, and the map re-minimises the function as a sum of products. This
	 * is the whole point of boolean algebra in one widget: the same function, drawn
	 * so the groupings you can see are the terms you can write.
	 */
	const N = 4;
	const GRAY = [0, 1, 3, 2];

	/** Presets as sets of minterms, so a reader can start from something familiar. */
	const PRESETS: { label: string; minterms: number[] }[] = [
		{ label: 'A XOR B', minterms: [4, 5, 6, 7, 8, 9, 10, 11] },
		{ label: 'Majority A,B,C', minterms: [3, 5, 6, 7, 11, 13, 14, 15] },
		{ label: 'A B + C D', minterms: [12, 13, 14, 15, 3, 7, 11] },
		{ label: 'All', minterms: Array.from({ length: 1 << N }, (_, i) => i) },
	];

	function cellIndex(row: number, col: number): number {
		const ab = GRAY[row]!;
		const cd = GRAY[col]!;
		return (((ab >> 1) & 1) << 3) | ((ab & 1) << 2) | (((cd >> 1) & 1) << 1) | (cd & 1);
	}

	function fromPreset(minterms: number[]): number[] {
		const next = new Array<number>(1 << N).fill(0);
		for (const m of minterms) next[m] = 1;
		return next;
	}

	let cells = $state<number[]>(fromPreset(PRESETS[0]!.minterms));

	const minterms = $derived(cells.flatMap((v, i) => (v === 1 ? [i] : [])));
	const dontCares = $derived(cells.flatMap((v, i) => (v === 2 ? [i] : [])));
	const result = $derived(minimize(minterms, N, dontCares));

	function toggle(index: number) {
		cells = cells.map((v, i) => (i === index ? (v + 1) % 3 : v));
	}

	function bits(v: number): string {
		return `${(v >> 1) & 1}${v & 1}`;
	}

	const symbol = (v: number) => (v === 1 ? '1' : v === 2 ? 'x' : '0');
</script>

<div class="km card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>Karnaugh map, four variables</h3>
		</div>
		<div class="presets">
			{#each PRESETS as p (p.label)}
				<button type="button" onclick={() => (cells = fromPreset(p.minterms))}>{p.label}</button>
			{/each}
			<button type="button" onclick={() => (cells = new Array(1 << N).fill(0))}>Clear</button>
		</div>
	</div>

	<p class="hint">
		Click a cell to cycle 0, 1, and a don't-care. Neighbouring cells differ by one bit, so any
		rectangle of 1s is one product term.
	</p>

	<div class="body">
		<div class="kmap" role="grid" aria-label="Karnaugh map">
			<div class="corner">
				<span>AB</span><span>CD</span>
			</div>
			{#each GRAY as cd (cd)}
				<div class="hdr col">{bits(cd)}</div>
			{/each}

			{#each GRAY as ab, r (ab)}
				<div class="hdr row">{bits(ab)}</div>
				{#each GRAY as _cd, c (_cd)}
					{@const idx = cellIndex(r, c)}
					<button
						type="button"
						class="cell"
						class:one={cells[idx] === 1}
						class:dc={cells[idx] === 2}
						role="gridcell"
						aria-label={`row ${r}, column ${c}: ${symbol(cells[idx]!)}`}
						onclick={() => toggle(idx)}
					>
						{symbol(cells[idx]!)}
					</button>
				{/each}
			{/each}
		</div>

		<div class="out">
			<p class="eyebrow">Minimised sum of products</p>
			<p class="expr tabular">{result.expression}</p>
			<dl class="stats">
				<div><dt>Product terms</dt><dd class="tabular">{result.terms}</dd></div>
				<div><dt>Literals</dt><dd class="tabular">{result.literals}</dd></div>
				<div><dt>True rows</dt><dd class="tabular">{minterms.length}</dd></div>
			</dl>
			<p class="note">
				The same table, read as a lookup, is a 16:1 multiplexer holding four bits of answer and
				four of address. That is exactly a four-input LUT in an FPGA: any function of four
				variables, one storage cell per row.
			</p>
		</div>
	</div>
</div>

<style>
	.km {
		padding: 1.2rem 1.3rem 1.4rem;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.presets button {
		background: none;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.2rem 0.6rem;
		color: var(--steel);
		font: inherit;
		font-size: 0.75rem;
		cursor: pointer;
	}
	.presets button:hover {
		color: var(--signal);
		border-color: var(--signal);
	}
	.hint {
		margin: 0.7rem 0 1.1rem;
		font-size: 0.85rem;
		color: var(--steel);
		max-width: 40rem;
	}
	.body {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1.4rem;
		align-items: start;
	}
	@media (max-width: 720px) {
		.body {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.kmap {
		display: grid;
		grid-template-columns: 2.2rem repeat(4, 2.6rem);
		grid-auto-rows: 2.6rem;
		gap: 3px;
	}
	.corner {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		font-family: var(--font-data);
		font-size: 0.7rem;
		color: var(--steel);
		padding: 2px;
	}
	.corner span:last-child {
		text-align: right;
	}
	.hdr {
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-data);
		font-size: 0.8rem;
		color: var(--steel);
	}
	.cell {
		border: 1px solid var(--hairline);
		border-radius: 5px;
		background: var(--sunken);
		color: var(--steel);
		font-family: var(--font-data);
		font-size: 1rem;
		cursor: pointer;
		transition:
			background 0.1s ease,
			border-color 0.1s ease;
	}
	.cell:hover {
		border-color: var(--signal);
	}
	.cell.one {
		background: var(--wash);
		border-color: var(--signal);
		color: var(--ink);
	}
	.cell.dc {
		border-style: dashed;
		border-color: var(--copper);
		color: var(--copper);
	}

	.out {
		min-width: 0;
	}
	.expr {
		font-size: 1.15rem;
		margin: 0.4rem 0 1rem;
		color: var(--ink);
		word-break: break-word;
	}
	.stats {
		display: flex;
		gap: 1.4rem;
		margin: 0 0 1rem;
	}
	.stats div {
		display: flex;
		flex-direction: column;
	}
	.stats dt {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--steel);
	}
	.stats dd {
		margin: 0;
		font-size: 1.4rem;
	}
	.note {
		font-size: 0.84rem;
		color: var(--steel);
		border-left: 2px solid var(--copper);
		padding-left: 0.8rem;
	}
</style>
