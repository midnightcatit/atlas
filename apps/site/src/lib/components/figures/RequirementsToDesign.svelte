<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * Requirements into design. The non-functional requirements of a URL shortener
	 * on the left, and the design levers each one forces on the right. The point of
	 * the method's first step: the levers are not chosen, they follow from the
	 * requirements, so asking for the requirements is asking for the design.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'req', label: 'Non-functional requirement' },
			{ id: 'design', label: 'Design lever' },
		],
		nodes: [
			{ id: 'readheavy', label: 'read-heavy', group: 'req', color: 'var(--chart-3)' },
			{ id: 'durable', label: 'a crash must not lose links', group: 'req', color: 'var(--chart-3)' },
			{ id: 'global', label: 'users worldwide', group: 'req', color: 'var(--chart-3)' },
			{ id: 'freshread', label: 'a read must see the latest write', group: 'req', color: 'var(--chart-3)' },
			{ id: 'cache', label: 'a cache for the hot links', group: 'design', color: 'var(--chart-1)' },
			{ id: 'replicate', label: 'replicate the store', group: 'design', color: 'var(--chart-1)' },
			{ id: 'regions', label: 'serve from several regions', group: 'design', color: 'var(--chart-1)' },
			{ id: 'quorum', label: 'route reads to a quorum', group: 'design', color: 'var(--chart-1)' },
		],
		edges: [
			{ from: 'readheavy', to: 'cache', label: 'forces' },
			{ from: 'durable', to: 'replicate', label: 'forces' },
			{ from: 'global', to: 'regions', label: 'forces' },
			{ from: 'freshread', to: 'quorum', label: 'forces' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={380}
	caption="Each non-functional requirement on the left forces a lever on the right, and that is the whole first step of the method. Ask for the requirements and the design mostly follows: read-heavy wants a cache, durability wants replication, a global audience wants regional service, and a fresh read wants a quorum. The levers are not a menu you pick from at the end; they are the consequences of the requirements you wrote down at the start."
/>
