<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A VPC with a public subnet and a private one, a load balancer at the front,
	 * and a private link to a managed service. The pattern almost every cloud design
	 * lands on: nothing that holds data is reachable from the internet.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'edge', label: 'Edge' },
			{ id: 'vpc', label: 'VPC' },
			{ id: 'private', label: 'Private' },
		],
		nodes: [
			{ id: 'user', label: 'user', group: 'edge', color: 'var(--chart-8)' },
			{ id: 'dns', label: 'DNS and edge cache', group: 'edge', color: 'var(--chart-4)' },
			{ id: 'igw', label: 'internet gateway', group: 'vpc', color: 'var(--chart-2)' },
			{ id: 'lb', label: 'load balancer, public subnet', group: 'vpc', color: 'var(--chart-1)' },
			{ id: 'app', label: 'app, private subnet', group: 'vpc', color: 'var(--chart-3)' },
			{ id: 'nat', label: 'NAT gateway, outbound only', group: 'vpc', color: 'var(--chart-6)' },
			{ id: 'db', label: 'database, private subnet', group: 'private', color: 'var(--chart-5)' },
			{ id: 'svc', label: 'managed service over private link', group: 'private', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'user', to: 'dns' },
			{ from: 'dns', to: 'igw' },
			{ from: 'igw', to: 'lb' },
			{ from: 'lb', to: 'app' },
			{ from: 'app', to: 'db' },
			{ from: 'app', to: 'nat', label: 'outbound' },
			{ from: 'app', to: 'svc' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={420}
	caption="The load balancer is the only thing the internet can reach. The app and the database sit in private subnets, reachable from each other and not from outside. Outbound traffic leaves through a NAT gateway that blocks inbound. The managed service is reached over a private link, so that traffic never crosses the open internet. Draw this once and the security groups write themselves."
/>
