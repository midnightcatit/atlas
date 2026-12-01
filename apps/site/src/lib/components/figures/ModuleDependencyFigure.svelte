<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * A layered design, read top to bottom. The interface calls the application,
	 * the application calls the domain and the infrastructure, and nothing calls
	 * back up. The direction of the arrows is the whole rule: keep it one way and
	 * each layer can be understood, tested, and replaced on its own.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'ui', label: 'Interface' },
			{ id: 'app', label: 'Application' },
			{ id: 'domain', label: 'Domain' },
			{ id: 'infra', label: 'Infrastructure' },
		],
		nodes: [
			{ id: 'http', label: 'HTTP / CLI', group: 'ui', color: 'var(--steel)' },
			{ id: 'place', label: 'place order', group: 'app', color: 'var(--signal)' },
			{ id: 'cancel', label: 'cancel order', group: 'app', color: 'var(--signal)' },
			{ id: 'rules', label: 'order rules', group: 'domain', color: 'var(--copper)' },
			{ id: 'pricing', label: 'pricing', group: 'domain', color: 'var(--copper)' },
			{ id: 'repo', label: 'order repository', group: 'infra', color: 'var(--chart-6)' },
			{ id: 'gw', label: 'exchange gateway', group: 'infra', color: 'var(--chart-6)' },
		],
		edges: [
			{ from: 'http', to: 'place' },
			{ from: 'http', to: 'cancel' },
			{ from: 'place', to: 'rules' },
			{ from: 'place', to: 'pricing' },
			{ from: 'place', to: 'repo' },
			{ from: 'cancel', to: 'rules' },
			{ from: 'rules', to: 'repo' },
			{ from: 'pricing', to: 'gw' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={340}
	caption="Every arrow points down a layer: interface to application, application to domain and infrastructure, domain to the repository through an interface. No arrow points back up, so there is no cycle. A single upward call from the repository into the domain would tie the two together and undo the point of the split."
/>
