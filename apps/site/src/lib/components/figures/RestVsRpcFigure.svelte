<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Three ways to expose the same logic, as three pipelines. REST names resources
	 * and leans on the web's cache; gRPC calls procedures with a typed schema; a
	 * GraphQL server exposes one endpoint and lets the client choose the fields. None
	 * is strictly better; they trade caching, typing, and control of the shape.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'rest', label: 'REST' },
			{ id: 'grpc', label: 'gRPC' },
			{ id: 'gql', label: 'GraphQL' },
		],
		nodes: [
			{ id: 'r1', label: 'GET /orders/42', group: 'rest', color: 'var(--chart-1)' },
			{ id: 'r2', label: 'JSON representation', group: 'rest', color: 'var(--chart-1)' },
			{ id: 'r3', label: 'cacheable, uniform', group: 'rest', color: 'var(--chart-1)' },
			{ id: 'g1', label: 'rpc GetOrder(42)', group: 'grpc', color: 'var(--chart-2)' },
			{ id: 'g2', label: 'protobuf message', group: 'grpc', color: 'var(--chart-2)' },
			{ id: 'g3', label: 'typed, streams', group: 'grpc', color: 'var(--chart-2)' },
			{ id: 'q1', label: 'query { order(id: 42) }', group: 'gql', color: 'var(--chart-3)' },
			{ id: 'q2', label: 'only the asked fields', group: 'gql', color: 'var(--chart-3)' },
			{ id: 'q3', label: 'one endpoint, no over-fetch', group: 'gql', color: 'var(--chart-3)' },
		],
		edges: [
			{ from: 'r1', to: 'r2' },
			{ from: 'r2', to: 'r3' },
			{ from: 'g1', to: 'g2' },
			{ from: 'g2', to: 'g3' },
			{ from: 'q1', to: 'q2' },
			{ from: 'q2', to: 'q3' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={360}
	caption="REST uses the verbs and status codes of HTTP and fits caches and browsers, at the cost of fixed resource shapes and sometimes more round trips. gRPC uses a compiled schema and binary framing over HTTP/2, which gives speed and streaming but poor reach from a browser. GraphQL puts the field selection in the query, which removes over-fetching at the cost of cacheability and of new server-side work for every query shape."
/>
