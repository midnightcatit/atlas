<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The path of one HTTPS request, as a flow diagram. A name is resolved, the
	 * connection is opened to the nearest edge, and the request is served from the
	 * edge cache or passed through a load balancer to an application server, which
	 * reads a cache and a database. The reply comes back the same way. Most of the
	 * hops exist to keep the request from reaching the origin at all.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'client', label: 'Client' },
			{ id: 'edge', label: 'Edge' },
			{ id: 'service', label: 'Service' },
			{ id: 'data', label: 'Data' },
		],
		nodes: [
			{ id: 'cli', label: 'browser, open TLS', group: 'client', color: 'var(--chart-3)' },
			{ id: 'dns', label: 'DNS: name to address', group: 'edge', color: 'var(--chart-6)' },
			{ id: 'cdn', label: 'CDN edge cache', group: 'edge', color: 'var(--chart-5)' },
			{ id: 'lb', label: 'load balancer', group: 'service', color: 'var(--signal)' },
			{ id: 'app', label: 'application server', group: 'service', color: 'var(--chart-1)' },
			{ id: 'cache', label: 'cache', group: 'data', color: 'var(--chart-3)' },
			{ id: 'db', label: 'database', group: 'data', color: 'var(--copper)' },
			{ id: 'resp', label: 'response rendered', group: 'client', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'cli', to: 'dns', label: 'lookup' },
			{ from: 'dns', to: 'cdn' },
			{ from: 'cdn', to: 'lb', label: 'cache miss' },
			{ from: 'lb', to: 'app', label: 'route' },
			{ from: 'app', to: 'cache', label: 'check' },
			{ from: 'app', to: 'db', label: 'query' },
			{ from: 'app', to: 'resp', label: 'reply' },
			{ from: 'cdn', to: 'resp', label: 'cache hit' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={420}
	caption="Each hop can answer the request itself or pass it on. The DNS answer points at the nearest edge, the CDN answers a cache hit without waking the origin, the load balancer picks a healthy server, and the application reads a cache before the database. A slow request is usually slow at one named hop, which is why the first step of debugging is to find which one, not to guess."
/>
