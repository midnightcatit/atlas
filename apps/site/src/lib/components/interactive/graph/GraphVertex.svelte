<script lang="ts" module>
	import type { VertexState } from './model';

	/** The data Svelte Flow carries on each vertex node. */
	export type VertexData = {
		label: string;
		badge: string | null;
		state: VertexState;
		focused: boolean;
	};
</script>

<script lang="ts">
	import { Handle, Position, type NodeProps, type Node } from '@xyflow/svelte';

	/**
	 * One vertex on the graph canvas: a circle with its name, and a small badge
	 * for the running distance, key, or count when the step carries one. The look
	 * is driven by the vertex's state, so a settled vertex, one waiting in the
	 * frontier, and the one being worked on read apart at a glance. It is
	 * presentational; the canvas above it owns the data and the layout.
	 */
	let { data, sourcePosition, targetPosition }: NodeProps<Node<VertexData>> = $props();

	const name = $derived(data.state === 'idle' ? data.label : `${data.label}, ${data.state}`);
</script>

<div class="vertex" data-state={data.state} class:focused={data.focused} role="img" aria-label={name}>
	<Handle type="target" position={targetPosition ?? Position.Top} isConnectable={false} style="opacity:0" />
	<span class="disc">{data.label}</span>
	{#if data.badge !== null}<span class="badge tabular">{data.badge}</span>{/if}
	<Handle type="source" position={sourcePosition ?? Position.Bottom} isConnectable={false} style="opacity:0" />
</div>

<style>
	.vertex {
		position: relative;
		width: 54px;
		height: 54px;
	}
	.disc {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		border-radius: 999px;
		border: 1.6px solid var(--steel);
		background: var(--die);
		color: var(--ink);
		font-family: var(--font-data);
		font-size: 15px;
		font-weight: 600;
		transition:
			border-color var(--dur-1) var(--ease-standard),
			background var(--dur-1) var(--ease-standard);
	}
	.badge {
		position: absolute;
		top: -7px;
		right: -9px;
		min-width: 1.2rem;
		padding: 0 5px;
		border-radius: 999px;
		border: 1px solid var(--hairline-strong);
		background: var(--sunken);
		color: var(--ink);
		font-size: 11px;
		line-height: 1.5;
		text-align: center;
	}

	.vertex[data-state='frontier'] .disc {
		border-color: var(--signal);
		background: color-mix(in oklab, var(--signal) 16%, var(--die));
	}
	.vertex[data-state='current'] .disc {
		border-color: var(--copper);
		background: color-mix(in oklab, var(--copper) 26%, var(--die));
	}
	.vertex[data-state='visited'] .disc {
		border-color: color-mix(in oklab, var(--chart-4) 70%, var(--hairline-strong));
		background: color-mix(in oklab, var(--chart-4) 20%, var(--die));
	}
	.vertex.focused .disc {
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--signal) 45%, transparent);
	}
</style>
