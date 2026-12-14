<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The query shape on the left, the store family it wants in the middle, an
	 * example on the right. The shape comes first: the store fixes the query you can
	 * afford, so choosing the store is choosing which question stays cheap.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'query', label: 'Query shape' },
			{ id: 'store', label: 'Store family' },
			{ id: 'use', label: 'Example' },
		],
		nodes: [
			{ id: 'q1', label: 'one value by key', group: 'query', color: 'var(--chart-2)' },
			{ id: 'q2', label: 'filter and join rows', group: 'query', color: 'var(--chart-1)' },
			{ id: 'q3', label: 'a whole nested record', group: 'query', color: 'var(--chart-3)' },
			{ id: 'q4', label: 'scan a huge history', group: 'query', color: 'var(--chart-4)' },
			{ id: 'q5', label: 'free-text and relevance', group: 'query', color: 'var(--chart-7)' },
			{ id: 'q6', label: 'a hot value read constantly', group: 'query', color: 'var(--chart-6)' },
			{ id: 's1', label: 'key-value', group: 'store', color: 'var(--chart-2)' },
			{ id: 's2', label: 'relational', group: 'store', color: 'var(--chart-1)' },
			{ id: 's3', label: 'document', group: 'store', color: 'var(--chart-3)' },
			{ id: 's4', label: 'warehouse', group: 'store', color: 'var(--chart-4)' },
			{ id: 's5', label: 'search index', group: 'store', color: 'var(--chart-7)' },
			{ id: 's6', label: 'cache', group: 'store', color: 'var(--chart-6)' },
			{ id: 'u1', label: 'sessions, feature flags', group: 'use', color: 'var(--steel)' },
			{ id: 'u2', label: 'accounts, orders, inventory', group: 'use', color: 'var(--steel)' },
			{ id: 'u3', label: 'content, profiles, events', group: 'use', color: 'var(--steel)' },
			{ id: 'u4', label: 'analytics, reporting', group: 'use', color: 'var(--steel)' },
			{ id: 'u5', label: 'a search box', group: 'use', color: 'var(--steel)' },
			{ id: 'u6', label: 'a leaderboard, a rate limit', group: 'use', color: 'var(--steel)' },
		],
		edges: [
			{ from: 'q1', to: 's1' },
			{ from: 'q2', to: 's2' },
			{ from: 'q3', to: 's3' },
			{ from: 'q4', to: 's4' },
			{ from: 'q5', to: 's5' },
			{ from: 'q6', to: 's6' },
			{ from: 's1', to: 'u1' },
			{ from: 's2', to: 'u2' },
			{ from: 's3', to: 'u3' },
			{ from: 's4', to: 'u4' },
			{ from: 's5', to: 'u5' },
			{ from: 's6', to: 'u6' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={460}
	caption="This is a starting map, not a rule. A relational engine with a JSON column often beats a separate document store, and most real systems run several families side by side. The question to answer first is what query you will need at three in the morning, and which store makes that query cheap. The store you pick fixes the query plan, the consistency, and the latency, so it is the first decision and not the last."
/>
