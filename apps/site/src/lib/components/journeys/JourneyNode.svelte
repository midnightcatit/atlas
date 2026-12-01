<script lang="ts">
	/**
	 * A node in a journey diagram: a service, coloured by the kind of work it does.
	 * Handles its own look so the flow diagram only has to say where things are.
	 */
	let { data }: { data: { label: string; color: string } } = $props();
</script>

<div class="jn" style={`--c: ${data.color}`}>
	<span class="dot"></span>
	<span class="label">{data.label}</span>
</div>

<style>
	.jn {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 9rem;
		padding: 0.5rem 0.75rem;
		border: 1.5px solid var(--c);
		border-radius: 8px;
		background: color-mix(in oklab, var(--c) 12%, var(--die));
		font-family: var(--font-display);
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--ink);
	}
	.dot {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		background: var(--c);
		flex: none;
	}
</style>
