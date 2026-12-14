<script lang="ts">
	import FlowDiagram from '$lib/components/flow/FlowDiagram.svelte';
	import type { FlowGraph } from '$lib/components/flow/types';

	/**
	 * The three storage primitives, the access pattern each is built for, and where
	 * it fits. Object storage is whole blobs by key, block storage is a disk a
	 * machine seeks into, file storage is a folder several machines share. The
	 * access pattern picks the primitive, not the other way round.
	 */
	const graph: FlowGraph = {
		groups: [
			{ id: 'prim', label: 'Primitive' },
			{ id: 'access', label: 'Access pattern' },
			{ id: 'use', label: 'Fits' },
		],
		nodes: [
			{ id: 'obj', label: 'object storage', group: 'prim', color: 'var(--chart-1)' },
			{ id: 'blk', label: 'block storage', group: 'prim', color: 'var(--chart-2)' },
			{ id: 'fil', label: 'file storage', group: 'prim', color: 'var(--chart-4)' },
			{ id: 'a1', label: 'whole object, put and get by key', group: 'access', color: 'var(--steel)' },
			{ id: 'a2', label: 'seek and rewrite small pieces', group: 'access', color: 'var(--steel)' },
			{ id: 'a3', label: 'many machines share the same files', group: 'access', color: 'var(--steel)' },
			{ id: 'u1', label: 'backups, media, logs, data lakes', group: 'use', color: 'var(--copper)' },
			{ id: 'u2', label: 'a database, one machine, one zone', group: 'use', color: 'var(--copper)' },
			{ id: 'u3', label: 'shared config, a legacy filesystem', group: 'use', color: 'var(--copper)' },
		],
		edges: [
			{ from: 'obj', to: 'a1' },
			{ from: 'blk', to: 'a2' },
			{ from: 'fil', to: 'a3' },
			{ from: 'a1', to: 'u1' },
			{ from: 'a2', to: 'u2' },
			{ from: 'a3', to: 'u3' },
		],
	};
</script>

<FlowDiagram
	{graph}
	height={400}
	caption="The access pattern comes first. A database seeks and rewrites small pieces, so it wants a block device. A backup is written whole and read whole, so it wants object storage. A shared working directory wants a filesystem. Choosing the primitive before the access pattern is how a system ends up slow in a way no code change fixes."
/>
