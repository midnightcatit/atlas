<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The translation path as an interactive Svelte Flow diagram. Each address
	 * either hits the TLB or walks the page table, and the diagram lights the path
	 * it took, with the hit and walk counts beside it.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'cpu', label: 'CPU' },
			{ id: 'tlb', label: 'TLB' },
			{ id: 'pt', label: 'Page table' },
			{ id: 'mem', label: 'Physical' },
		],
		nodes: [
			{ id: 'va', label: 'virtual address', group: 'cpu', color: 'var(--chart-2)' },
			{ id: 'tlb', label: 'TLB', group: 'tlb', color: 'var(--chart-4)' },
			{ id: 'pt', label: 'page table walk', group: 'pt', color: 'var(--chart-5)' },
			{ id: 'frame', label: 'frame', group: 'mem', color: 'var(--signal)' },
		],
		edges: [
			{ from: 'va', to: 'tlb', label: 'lookup' },
			{ from: 'tlb', to: 'frame', label: 'hit' },
			{ from: 'tlb', to: 'pt', label: 'miss' },
			{ from: 'pt', to: 'frame', label: 'walk' },
		],
	};

	const ADDRESSES = [0x1000, 0x1000, 0x2000, 0x3000, 0x1000, 0x1000, 0x4000, 0x2000];

	let i = $state(0);
	let tlb = $state<number[]>([]);
	let hits = $state(0);
	let walks = $state(0);
	let active = $state<string[]>([]);

	function step() {
		if (i >= ADDRESSES.length) return;
		const page = ADDRESSES[i]! >> 12;
		i += 1;
		if (tlb.includes(page)) {
			hits += 1;
			active = ['tlb', 'frame'];
			tlb = [page, ...tlb.filter((p) => p !== page)].slice(0, 3);
		} else {
			walks += 1;
			active = ['pt', 'frame'];
			tlb = [page, ...tlb].slice(0, 3);
		}
	}
	function reset() {
		i = 0;
		tlb = [];
		hits = 0;
		walks = 0;
		active = [];
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>TLB and the page walk</h3>
		</div>
		<div class="controls">
			<button type="button" onclick={step}>Translate next</button>
			<button type="button" class="reset" onclick={reset}>Reset</button>
		</div>
	</div>
	<FlowDiagram {graph} highlight={active} height={440} />
	<div class="readout">
		<span>TLB hits</span><b class="tabular">{hits}</b>
		<span class="op">·</span>
		<span>Page walks</span><b class="tabular">{walks}</b>
		<span class="op">·</span>
		<span>TLB holds (pages)</span><b class="tabular">{tlb.map((p) => '0x' + p.toString(16)).join(' ') || '·'}</b>
		<span class="op">·</span>
		<span>Step</span><b class="tabular">{Math.min(i, ADDRESSES.length)}/{ADDRESSES.length}</b>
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
</style>
