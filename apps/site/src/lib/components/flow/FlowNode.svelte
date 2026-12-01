<script lang="ts">
	import { Handle, Position } from '@xyflow/svelte';

	/**
	 * A node in a flow diagram. One look for every diagram in the site, tinted by
	 * the colour the graph assigns. The handles are what let the edges in and out;
	 * without them the graph has no paths, only boxes.
	 */
	let { data }: { data: { label: string; color: string } } = $props();
</script>

<div class="fn" style={`--c: ${data.color}`}>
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
	}
	.dot {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--c);
		flex: none;
	}
	/* Keep the handles small and quiet; they are anchors, not decoration. */
	:global(.fn .svelte-flow__handle) {
		width: 6px;
		height: 6px;
		background: var(--c);
		border: 1px solid var(--die);
	}
</style>
