<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import TraceMap from '$lib/components/interactive/TraceMap.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * One graph, two traversals, walked in order. The graph is small and fixed;
	 * the columns are the breadth-first layers from the start vertex A. BFS reads
	 * the columns left to right, so it finds the fewest-edge route to every vertex
	 * first. DFS dives down one branch and backtracks, the same edges in a
	 * different order. Stepping through shows the order change while the cost
	 * stays the same, which is the trade the module makes: it is the order that
	 * differs, not the work.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'l0', label: 'start' },
			{ id: 'l1', label: 'one edge' },
			{ id: 'l2', label: 'two edges' },
			{ id: 'l3', label: 'three edges' },
		],
		nodes: [
			{ id: 'a', label: 'A', group: 'l0', color: 'var(--copper)' },
			{ id: 'b', label: 'B', group: 'l1', color: 'var(--signal)' },
			{ id: 'c', label: 'C', group: 'l1', color: 'var(--signal)' },
			{ id: 'd', label: 'D', group: 'l2', color: 'var(--chart-2)' },
			{ id: 'e', label: 'E', group: 'l2', color: 'var(--chart-2)' },
			{ id: 'f', label: 'F', group: 'l3', color: 'var(--chart-6)' },
			{ id: 'g', label: 'G', group: 'l3', color: 'var(--chart-6)' },
		],
		edges: [
			{ from: 'a', to: 'b' },
			{ from: 'a', to: 'c' },
			{ from: 'b', to: 'd' },
			{ from: 'b', to: 'e' },
			{ from: 'c', to: 'f' },
			{ from: 'e', to: 'g' },
		],
	};

	type Visit = { node: string; detail: string; state: string };

	const bfs: Visit[] = [
		{ node: 'a', detail: 'A goes on the queue. Everything one edge away is reached before anything two edges away.', state: 'distance 0' },
		{ node: 'b', detail: 'A neighbour of A, so one edge away.', state: 'distance 1' },
		{ node: 'c', detail: 'The other neighbour of A, also one edge away.', state: 'distance 1' },
		{ node: 'd', detail: 'Reached through B, two edges from A.', state: 'distance 2' },
		{ node: 'e', detail: 'The other child of B, two edges from A.', state: 'distance 2' },
		{ node: 'f', detail: 'Reached through C, two edges from A.', state: 'distance 2' },
		{ node: 'g', detail: 'Reached through E, three edges from A. BFS found it by the fewest edges, which is its promise.', state: 'distance 3' },
	];

	const dfs: Visit[] = [
		{ node: 'a', detail: 'Depth-first follows one branch to its end before it backs up.', state: 'depth 0' },
		{ node: 'b', detail: 'Into B, the first neighbour of A.', state: 'depth 1' },
		{ node: 'd', detail: 'B has no child below D, so the walk backs up to B.', state: 'depth 2' },
		{ node: 'e', detail: 'Back at B, into the next child.', state: 'depth 2' },
		{ node: 'g', detail: 'Down from E. G is a leaf, so the walk backs all the way up.', state: 'depth 3' },
		{ node: 'c', detail: 'Back at A, into C, the branch BFS visited second.', state: 'depth 1' },
		{ node: 'f', detail: 'The last child. Every vertex and edge has now been seen once.', state: 'depth 2' },
	];

	let mode = $state<'bfs' | 'dfs'>('bfs');
	let index = $state(0);

	const order = $derived(mode === 'bfs' ? bfs : dfs);
	const label = $derived(mode === 'bfs' ? 'Breadth-first' : 'Depth-first');
	const steps = $derived(
		order.map((v, i) => ({
			title: `Step ${i + 1}: ${v.node}`,
			detail: v.detail,
			state: v.state,
		})),
	);
	const current = $derived(order[index] ?? order[0]!);
	const highlight = $derived([current.node]);

	function setMode(next: 'bfs' | 'dfs') {
		mode = next;
		index = 0;
	}
</script>

<div class="lab card">
	<div class="head">
		<div>
			<p class="eyebrow">Interactive</p>
			<h3>One graph, two traversals</h3>
			<p class="lede">
				The same seven vertices from A, walked breadth-first or depth-first. Step through to see
				each order; the columns are the BFS distance layers, so only the reading order changes.
			</p>
		</div>
		<div class="modes" role="group" aria-label="Traversal">
			<button type="button" class:on={mode === 'bfs'} aria-pressed={mode === 'bfs'} onclick={() => setMode('bfs')}>Breadth-first</button>
			<button type="button" class:on={mode === 'dfs'} aria-pressed={mode === 'dfs'} onclick={() => setMode('dfs')}>Depth-first</button>
		</div>
	</div>

	<FlowDiagram
		{graph}
		highlight={highlight}
		height={440}
		caption="Both trails touch every vertex and edge once, so each costs time proportional to vertices plus edges; only breadth-first promises the fewest edges to every vertex. Depth-first is the tool when the question is about structure, a cycle or a topological order, rather than the shortest route."
	/>

	<TraceMap {steps} bind:index label={`${label} traversal`} />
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
		margin-bottom: 0.7rem;
	}
	h3 {
		font-size: 1.05rem;
		margin-top: 0.2rem;
	}
	.lede {
		margin: 0.3rem 0 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 38rem;
	}
	.modes {
		display: inline-flex;
		gap: 0.4rem;
	}
	.modes button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--steel);
		background: none;
		cursor: pointer;
	}
	.modes button:hover {
		border-color: var(--signal);
		color: var(--ink);
	}
	.modes button.on {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--die);
	}
</style>
