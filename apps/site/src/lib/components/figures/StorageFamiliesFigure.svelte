<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The shape of the access pattern decides the family of store. Records you join
	 * want a relational engine; one value fetched by key wants a key-value store;
	 * a document read whole wants a document store; a huge scan over history wants a
	 * warehouse. Picking the family is picking the query you can afford later.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'work', label: 'Access pattern' },
			{ id: 'store', label: 'Store family' },
			{ id: 'use', label: 'Typical use' },
		],
		nodes: [
			{ id: 'join', label: 'many records, filtered and joined', group: 'work', color: 'var(--chart-1)' },
			{ id: 'key', label: 'one value fetched by key', group: 'work', color: 'var(--chart-2)' },
			{ id: 'doc', label: 'a whole document read at once', group: 'work', color: 'var(--chart-3)' },
			{ id: 'scan', label: 'wide scans over history', group: 'work', color: 'var(--chart-4)' },
			{ id: 'rel', label: 'relational, SQL', group: 'store', color: 'var(--chart-1)' },
			{ id: 'kv', label: 'key-value store', group: 'store', color: 'var(--chart-2)' },
			{ id: 'ds', label: 'document store', group: 'store', color: 'var(--chart-3)' },
			{ id: 'wh', label: 'column warehouse', group: 'store', color: 'var(--chart-4)' },
			{ id: 'u1', label: 'accounts, orders, inventory', group: 'use', color: 'var(--steel)' },
			{ id: 'u2', label: 'sessions, cache, feature flags', group: 'use', color: 'var(--steel)' },
			{ id: 'u3', label: 'content, profiles, events', group: 'use', color: 'var(--steel)' },
			{ id: 'u4', label: 'analytics, reporting', group: 'use', color: 'var(--steel)' },
		],
		edges: [
			{ from: 'join', to: 'rel' },
			{ from: 'key', to: 'kv' },
			{ from: 'doc', to: 'ds' },
			{ from: 'scan', to: 'wh' },
			{ from: 'rel', to: 'u1' },
			{ from: 'kv', to: 'u2' },
			{ from: 'ds', to: 'u3' },
			{ from: 'wh', to: 'u4' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={420}
	caption="This is a starting map, not a rule. A relational engine with a document column often beats a separate document store, and many systems run two families side by side. The question to answer first is what query you will need at three in the morning, and which store makes that query cheap."
/>
