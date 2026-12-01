<script lang="ts">
	import TimingDiagram, { type Wave } from './TimingDiagram.svelte';

	/**
	 * A clocked D flip-flop. Set D, then advance the clock; Q copies D at the rising
	 * edge and holds it until the next edge. The trace below shows the clock, the
	 * input, and the output over time, which is the whole idea of sequential logic:
	 * the output is the input from one edge ago.
	 */
	let d = $state(0);
	let q = $state(0);
	let history = $state<{ clk: number; d: number; q: number }[]>([
		{ clk: 0, d: 0, q: 0 },
		{ clk: 1, d: 0, q: 0 },
	]);

	function tick() {
		const sampled = d;
		history = [...history, { clk: 0, d, q }, { clk: 1, d, q: sampled }].slice(-24);
		q = sampled;
	}

	function reset() {
		d = 0;
		q = 0;
		history = [
			{ clk: 0, d: 0, q: 0 },
			{ clk: 1, d: 0, q: 0 },
		];
	}

	const waves = $derived<Wave[]>([
		{ name: 'CLK', values: history.map((h) => h.clk), color: 'var(--chart-6)' },
		{ name: 'D', values: history.map((h) => h.d), color: 'var(--chart-2)' },
		{ name: 'Q', values: history.map((h) => h.q), color: 'var(--chart-4)' },
	]);
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>A clocked D flip-flop</h3>
		</div>
		<div class="controls">
			<button type="button" class="d" class:on={d === 1} onclick={() => (d ^= 1)}>
				D = {d}
			</button>
			<button type="button" class="tick" onclick={tick}>Clock edge ↑</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>

	<p class="hint">
		Set D, then advance the clock. Q only changes on the rising edge and holds in between, which is
		what makes a bank of these a <span class="k">register</span>.
	</p>

	<div class="readout">
		<span>D</span><b class="tabular" class:on={d === 1}>{d}</b>
		<span class="op">→ edge →</span>
		<span>Q</span><b class="tabular" class:on={q === 1}>{q}</b>
	</div>

	<div class="trace">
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
		flex-wrap: wrap;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.8rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--steel);
		background: none;
		cursor: pointer;
	}
	.controls .d.on {
		border-color: var(--signal);
		color: var(--signal);
		background: var(--wash);
	}
	.controls .tick {
		color: var(--ink);
		border-color: var(--copper);
	}
	.controls button:hover {
		border-color: var(--signal);
	}
	.hint {
		margin: 0.8rem 0 1.1rem;
		font-size: 0.85rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.hint .k {
		color: var(--copper);
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.85rem;
		color: var(--steel);
		margin-bottom: 1rem;
	}
	.readout b {
		font-size: 1.3rem;
		color: var(--steel);
		min-width: 1.2rem;
	}
	.readout b.on {
		color: var(--signal);
	}
	.op {
		font-family: var(--font-data);
		font-size: 0.75rem;
		color: var(--hairline-strong);
	}
	.trace {
		border-top: 1px solid var(--hairline);
		padding-top: 1rem;
	}
</style>
