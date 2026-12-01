<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A two-bit saturating-counter branch predictor as an interactive Svelte Flow
	 * state machine. The extra bit over a one-bit predictor is hysteresis: the
	 * branch must go the other way twice before the prediction flips.
	 */
	const ORDER = ['SNT', 'WNT', 'WT', 'ST'];
	const graph: FlowGraph = {
		groups: [{ id: 'fsm', label: 'Counter state' }],
		nodes: [
			{ id: 'SNT', label: 'strongly not taken', group: 'fsm', color: 'var(--chart-2)' },
			{ id: 'WNT', label: 'weakly not taken', group: 'fsm', color: 'var(--chart-2)' },
			{ id: 'WT', label: 'weakly taken', group: 'fsm', color: 'var(--chart-4)' },
			{ id: 'ST', label: 'strongly taken', group: 'fsm', color: 'var(--chart-4)' },
		],
		edges: [
			{ from: 'SNT', to: 'SNT', label: 'N' },
			{ from: 'SNT', to: 'WNT', label: 'T' },
			{ from: 'WNT', to: 'SNT', label: 'N' },
			{ from: 'WNT', to: 'WT', label: 'T' },
			{ from: 'WT', to: 'WNT', label: 'N' },
			{ from: 'WT', to: 'ST', label: 'T' },
			{ from: 'ST', to: 'WT', label: 'N' },
			{ from: 'ST', to: 'ST', label: 'T' },
		],
	};

	let current = $state('WNT');
	let outcomes = $state('');
	let correct = $state(0);
	let total = $state(0);

	function feed(reallyTaken: boolean) {
		const predictedTaken = current === 'WT' || current === 'ST';
		total += 1;
		if (predictedTaken === reallyTaken) correct += 1;
		const i = ORDER.indexOf(current);
		current = ORDER[Math.min(3, Math.max(0, i + (reallyTaken ? 1 : -1)))]!;
		outcomes = (outcomes + (reallyTaken ? 'T' : 'N')).slice(-24);
	}
	function reset() {
		current = 'WNT';
		outcomes = '';
		correct = 0;
		total = 0;
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>Two-bit branch predictor</h3>
		</div>
		<div class="controls">
			<button type="button" onclick={() => feed(true)}>Taken</button>
			<button type="button" onclick={() => feed(false)}>Not taken</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>
	<FlowDiagram {graph} highlight={[current]} height={240} />
	<div class="readout">
		<span>State</span><b>{current}</b>
		<span class="op">·</span>
		<span>Predicts</span><b>{current === 'WT' || current === 'ST' ? 'taken' : 'not taken'}</b>
		<span class="op">·</span>
		<span>Correct</span><b class="tabular">{correct}/{total}</b>
		<span class="op">·</span>
		<span>Outcomes</span><b class="tabular trace">{outcomes || '·'}</b>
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
		margin-bottom: 0.6rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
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
	.readout {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-size: 0.82rem;
		color: var(--steel);
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}
	.readout b {
		font-size: 1rem;
		color: var(--ink);
	}
	.readout .trace {
		letter-spacing: 0.06em;
	}
	.op {
		color: var(--hairline-strong);
	}
</style>
