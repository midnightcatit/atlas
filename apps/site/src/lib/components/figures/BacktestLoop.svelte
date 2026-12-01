<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The backtest loop. Data feeds a signal, the signal sets a target, orders move
	 * the portfolio toward it, a fill model decides what was actually traded, and
	 * the result feeds back. The order of the steps is what keeps it honest: the
	 * signal must see only the past.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'decide', label: 'Decide' },
			{ id: 'trade', label: 'Trade' },
			{ id: 'measure', label: 'Measure' },
		],
		nodes: [
			{ id: 'data', label: 'data at t', group: 'decide', color: 'var(--chart-2)' },
			{ id: 'signal', label: 'signal', group: 'decide', color: 'var(--chart-1)' },
			{ id: 'target', label: 'target position', group: 'decide', color: 'var(--chart-3)' },
			{ id: 'orders', label: 'orders', group: 'trade', color: 'var(--chart-4)' },
			{ id: 'fill', label: 'fill model', group: 'trade', color: 'var(--signal)' },
			{ id: 'book', label: 'portfolio', group: 'trade', color: 'var(--copper)' },
			{ id: 'pnl', label: 'PnL and metrics', group: 'measure', color: 'var(--steel)' },
		],
		edges: [
			{ from: 'data', to: 'signal' },
			{ from: 'signal', to: 'target' },
			{ from: 'target', to: 'orders' },
			{ from: 'orders', to: 'fill', label: 'price and qty' },
			{ from: 'fill', to: 'book' },
			{ from: 'book', to: 'pnl' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={280}
	caption="The fill model is where a backtest tells the truth or lies. It decides the price and quantity you actually got, and a model that fills at the midpoint for free is optimistic by half the spread on every trade. Everything downstream, the PnL and the drawdown, inherits that optimism."
/>
