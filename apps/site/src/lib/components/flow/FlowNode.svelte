<script lang="ts">
	/**
	 * A node in a flow diagram. One look for every diagram in the site, tinted by
	 * the colour the graph assigns.
	 */
	let { data }: { data: { label: string; color: string } } = $props();
</script>

<div class="fn" style={`--c: ${data.color}`}>
	<span class="dot"></span>
	<span class="label">{data.label}</span>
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
</style>
