<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A cache lookup as an interactive Svelte Flow diagram. Each address is decoded
	 * to an index and a tag; the index picks a set, the tag decides hit or miss. The
	 * diagram lights the path, and the strip below is the recent history.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'cpu', label: 'CPU' },
			{ id: 'cache', label: 'Cache' },
			{ id: 'out', label: 'Result' },
		],
		nodes: [
			{ id: 'addr', label: 'address', group: 'cpu', color: 'var(--chart-2)' },
			{ id: 'index', label: 'index picks set', group: 'cache', color: 'var(--chart-4)' },
			{ id: 'tag', label: 'tag compare', group: 'cache', color: 'var(--chart-4)' },
			{ id: 'hit', label: 'hit', group: 'out', color: 'var(--signal)' },
			{ id: 'miss', label: 'miss', group: 'out', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'addr', to: 'index' },
			{ from: 'addr', to: 'tag' },
			{ from: 'index', to: 'hit', label: 'match' },
			{ from: 'tag', to: 'hit' },
			{ from: 'index', to: 'miss', label: 'no match' },
			{ from: 'tag', to: 'miss' },
		],
	};

	const LINE = 64;
	const SETS = 8;
	// Addresses, in bytes. Some repeat, some stride.
	const TRACE = [0, 64, 128, 0, 64, 512, 576, 0, 128, 640];

	let i = $state(0);
	let tags = $state<(number | null)[]>(Array(SETS).fill(null));
	let hits = $state(0);
	let misses = $state(0);
	let history = $state<boolean[]>([]);
	let active = $state<string[]>([]);

	function step() {
		if (i >= TRACE.length) return;
		const addr = TRACE[i]!;
		i += 1;
		const line = Math.floor(addr / LINE);
		const set = line % SETS;
		const tag = Math.floor(line / SETS);
		if (tags[set] === tag) {
			hits += 1;
			active = ['index', 'tag', 'hit'];
		} else {
			misses += 1;
			active = ['index', 'tag', 'miss'];
			tags = tags.map((t, s) => (s === set ? tag : t));
		}
		history = [...history, tags[set] === tag].slice(-28);
	}
	function reset() {
		i = 0;
		tags = Array(SETS).fill(null);
		hits = 0;
		misses = 0;
		history = [];
		active = [];
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>Cache lookup, index and tag</h3>
		</div>
		<div class="controls">
			<button type="button" onclick={step}>Next access</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>
	<FlowDiagram {graph} highlight={active} height={220} />
	<div class="readout">
		<span>Hits</span><b class="tabular">{hits}</b>
		<span class="op">·</span>
		<span>Misses</span><b class="tabular">{misses}</b>
		<span class="op">·</span>
		<span>Access</span><b class="tabular">{Math.min(i, TRACE.length)}/{TRACE.length}</b>
	</div>
	<div class="strip" aria-hidden="true">
		{#each history as h, k (k)}
			<span class="cell" class:hit={h}></span>
		{/each}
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
	.op {
		color: var(--hairline-strong);
	}
	.strip {
		display: flex;
		gap: 2px;
		margin-top: 0.7rem;
	}
	.cell {
		width: 0.7rem;
		height: 1rem;
		border-radius: 2px;
		background: var(--copper);
		opacity: 0.7;
	}
	.cell.hit {
		background: var(--signal);
		opacity: 1;
	}
</style>
