<script lang="ts">
	import TimingDiagram, { type Wave } from './TimingDiagram.svelte';

	/**
	 * A one-bit full adder, the smallest circuit that does arithmetic. Toggle A, B
	 * and carry-in; sum and carry-out come from the same boolean expressions a gate
	 * network would produce. Every toggle is appended to a trace, so the outputs can
	 * be watched changing with the inputs rather than read off a static table.
	 */
	type Row = { a: number; b: number; cin: number };
	type Key = 'a' | 'b' | 'cin';

	let a = $state(0);
	let b = $state(0);
	let cin = $state(0);
	let history = $state<Row[]>([{ a: 0, b: 0, cin: 0 }]);

	const inputs: { key: Key; label: string }[] = [
		{ key: 'a', label: 'A' },
		{ key: 'b', label: 'B' },
		{ key: 'cin', label: 'Cin' },
	];

	function valueOf(key: Key): number {
		return key === 'a' ? a : key === 'b' ? b : cin;
	}

	function toggle(key: Key) {
		if (key === 'a') a ^= 1;
		else if (key === 'b') b ^= 1;
		else cin ^= 1;
		history = [...history, { a, b, cin }].slice(-24);
	}

	function reset() {
		a = 0;
		b = 0;
		cin = 0;
		history = [{ a: 0, b: 0, cin: 0 }];
	}

	function sum(r: Row): number {
		return (r.a ^ r.b ^ r.cin) & 1;
	}
	function cout(r: Row): number {
		return ((r.a & r.b) | (r.b & r.cin) | (r.a & r.cin)) & 1;
	}

	const table: Row[] = [0, 1].flatMap((A) =>
		[0, 1].flatMap((B) => [0, 1].map((C) => ({ a: A, b: B, cin: C }))),
	);

	const active = $derived({ a, b, cin });
	const isActive = (r: Row) => r.a === active.a && r.b === active.b && r.cin === active.cin;

	const waves = $derived<Wave[]>([
		{ name: 'A', values: history.map((r) => r.a), color: 'var(--chart-2)' },
		{ name: 'B', values: history.map((r) => r.b), color: 'var(--chart-2)' },
		{ name: 'Cin', values: history.map((r) => r.cin), color: 'var(--chart-2)' },
		{ name: 'Sum', values: history.map(sum), color: 'var(--chart-4)' },
		{ name: 'Cout', values: history.map(cout), color: 'var(--chart-5)' },
	]);
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>One-bit full adder</h3>
		</div>
		<button type="button" class="reset" onclick={reset}>Reset trace</button>
	</div>

	<div class="body">
		<div class="inout">
			<div class="inputs">
				{#each inputs as t (t.key)}
					<button
						type="button"
						class="bit"
						class:on={valueOf(t.key) === 1}
						aria-pressed={valueOf(t.key) === 1}
						onclick={() => toggle(t.key)}
					>
						<span class="eyebrow">{t.label}</span>
						<span class="val tabular">{valueOf(t.key)}</span>
					</button>
				{/each}
			</div>
			<div class="arrow" aria-hidden="true">→</div>
			<div class="outputs">
				<div class="out">
					<span class="eyebrow">Sum</span>
					<span class="val tabular" class:on={sum(active) === 1}>{sum(active)}</span>
				</div>
				<div class="out">
					<span class="eyebrow">Cout</span>
					<span class="val tabular" class:on={cout(active) === 1}>{cout(active)}</span>
				</div>
			</div>
		</div>

		<table class="truth">
			<caption class="eyebrow">Truth table</caption>
			<thead>
				<tr><th>A</th><th>B</th><th>Cin</th><th>Sum</th><th>Cout</th></tr>
			</thead>
			<tbody>
				{#each table as r, i (i)}
					<tr class:active={isActive(r)}>
						<td>{r.a}</td>
						<td>{r.b}</td>
						<td>{r.cin}</td>
						<td class="hi">{sum(r)}</td>
						<td class="hi">{cout(r)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<div class="trace">
		<p class="eyebrow">Timing</p>
		<TimingDiagram {waves} />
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
		margin-bottom: 1rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.reset {
		background: none;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		color: var(--steel);
		font: inherit;
		font-size: 0.78rem;
		cursor: pointer;
	}
	.body {
		display: grid;
		gap: 1.2rem;
		grid-template-columns: minmax(0, 1fr);
	}
	@media (min-width: 720px) {
		.body {
			grid-template-columns: 1fr auto;
			align-items: start;
		}
	}
	.inout {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.inputs,
	.outputs {
		display: flex;
		gap: 0.6rem;
	}
	.bit,
	.out {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		min-width: 3.4rem;
		padding: 0.5rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
	}
	.bit {
		cursor: pointer;
		font: inherit;
	}
	.bit.on,
	.out:has(.on) {
		border-color: var(--signal);
		background: var(--wash);
	}
	.val {
		font-size: 1.5rem;
		line-height: 1;
		color: var(--steel);
	}
	.on .val,
	.val.on {
		color: var(--signal);
	}
	.arrow {
		font-family: var(--font-data);
		color: var(--hairline-strong);
		font-size: 1.4rem;
	}
	.truth {
		border-collapse: collapse;
		font-size: 0.85rem;
	}
	.truth caption {
		text-align: left;
		margin-bottom: 0.4rem;
	}
	.truth th,
	.truth td {
		padding: 0.3rem 0.7rem;
		text-align: center;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--font-data);
		font-variant-numeric: tabular-nums;
	}
	.truth th {
		color: var(--steel);
		font-weight: 500;
	}
	.truth tr.active {
		background: var(--wash);
	}
	.truth tr.active td {
		color: var(--ink);
	}
	.truth td.hi {
		color: var(--copper);
	}
	.trace {
		margin-top: 1.4rem;
		padding-top: 1.2rem;
		border-top: 1px solid var(--hairline);
	}
	.trace .eyebrow {
		margin-bottom: 0.6rem;
	}
</style>
