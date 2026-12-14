<script lang="ts">
	/**
	 * A small "i" that opens a short explanation. Hover and keyboard focus show it
	 * (via CSS), and a click toggles it for touch, where there is no hover. The
	 * popover is animated in by the shared `.info-pop` styles.
	 */
	let { label = 'More information', text }: { label?: string; text: string } = $props();
	let open = $state(false);
</script>

<span class="info" class:is-open={open}>
	<button
		type="button"
		class="info-btn"
		aria-label={label}
		aria-expanded={open}
		onclick={() => (open = !open)}
		onkeydown={(e) => e.key === 'Escape' && (open = false)}
	>i</button>
	<span class="info-pop" role="tooltip">{text}</span>
</span>
