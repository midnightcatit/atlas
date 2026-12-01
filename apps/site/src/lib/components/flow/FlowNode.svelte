<script lang="ts">
	import { Handle, Position } from '@xyflow/svelte';

	/**
	 * A node in a flow diagram. One look for every diagram in the site, tinted by
	 * the colour the graph assigns, and lit when it is the active node of an
	 * interactive diagram. The handles are what let the edges in and out.
	 */
	let { data }: { data: { label: string; color: string; active?: boolean } } = $props();
</script>

<div class="fn" class:active={data.active} style={`--c: ${data.color}`}>
	<Handle type="target" position={Position.Left} />
	<span class="dot"></span>
	<span class="label">{data.label}</span>
	<Handle type="source" position={Position.Right} />
</div>

<style>
	.fn {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 8rem;
		padding: 0.45rem 0.7rem;
		border: 1.5px solid var(--c);
		border-radius: 8px;
		background: color-mix(in oklab, var(--c) 12%, var(--die));
		font-family: var(--font-display);
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--ink);
		transition:
			box-shadow 0.15s ease,
			border-color 0.15s ease;
	}
	.fn.active {
		border-width: 2.5px;
		box-shadow: 0 0 0 4px color-mix(in oklab, var(--c) 35%, transparent);
	}
	.dot {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--c);
		flex: none;
	}
	:global(.fn .svelte-flow__handle) {
		width: 6px;
		height: 6px;
		background: var(--c);
		border: 1px solid var(--die);
	}
</style>
