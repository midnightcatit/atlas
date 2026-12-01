<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The 101 sequence detector as an interactive Svelte Flow state machine. Feeding
	 * a bit moves the machine and lights the current state, so the diagram is the
	 * control, not a picture of it.
	 */
	const TRANSITIONS: Record<string, { state: string; out: number }> = {
		'S0|0': { state: 'S0', out: 0 },
		'S0|1': { state: 'S1', out: 0 },
		'S1|0': { state: 'S2', out: 0 },
		'S1|1': { state: 'S1', out: 0 },
		'S2|0': { state: 'S0', out: 0 },
		'S2|1': { state: 'S3', out: 1 },
		'S3|0': { state: 'S2', out: 0 },
		'S3|1': { state: 'S1', out: 0 },
	};

	const graph: FlowGraph = {
		groups: [{ id: 'fsm', label: 'States' }],
		nodes: [
			{ id: 'S0', label: 'S0 · nothing', group: 'fsm', color: 'var(--chart-3)' },
			{ id: 'S1', label: 'S1 · seen 1', group: 'fsm', color: 'var(--chart-3)' },
			{ id: 'S2', label: 'S2 · seen 10', group: 'fsm', color: 'var(--chart-3)' },
			{ id: 'S3', label: 'S3 · seen 101', group: 'fsm', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'S0', to: 'S0', label: '0' },
			{ from: 'S0', to: 'S1', label: '1' },
			{ from: 'S1', to: 'S1', label: '1' },
			{ from: 'S1', to: 'S2', label: '0' },
			{ from: 'S2', to: 'S3', label: '1 / out' },
			{ from: 'S2', to: 'S0', label: '0' },
			{ from: 'S3', to: 'S1', label: '1' },
			{ from: 'S3', to: 'S2', label: '0' },
		],
	};

	let current = $state('S0');
	let trace = $state('');
	let out = $state(0);

	function feed(bit: 0 | 1) {
		const t = TRANSITIONS[`${current}|${bit}`]!;
		trace = (trace + bit).slice(-24);
		out = t.out;
		current = t.state;
	}
	function reset() {
		current = 'S0';
		trace = '';
		out = 0;
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>State machine: find 101</h3>
		</div>
		<div class="controls">
			<button type="button" onclick={() => feed(0)}>Feed 0</button>
			<button type="button" onclick={() => feed(1)}>Feed 1</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>
	<FlowDiagram {graph} highlight={[current]} height={240} />
	<div class="readout">
		<span>Current</span><b class="tabular">{current}</b>
		<span class="op">·</span>
		<span>Last output</span><b class="tabular" class:on={out === 1}>{out}</b>
		<span class="op">·</span>
		<span>Input so far</span><b class="tabular trace">{trace || '·'}</b>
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
	.readout b.on {
		color: var(--signal);
	}
	.readout .trace {
		letter-spacing: 0.06em;
	}
	.op {
		color: var(--hairline-strong);
	}
</style>
