<script lang="ts">
	/**
	 * A small "i" that opens a short explanation. Hover and keyboard focus show it
	 * (via CSS), and a click toggles it for touch, where there is no hover. The
	 * popover is animated in by the shared `.info-pop` styles.
	 */
	let { label = 'More information', text }: { label?: string; text: string } = $props();
	let open = $state(false);
	// A stable, unique id links the button to its popover for screen readers.
	const popoverId = $props.id();
</script>

<span class="info" class:is-open={open}>
	<button
		type="button"
		class="info-btn"
		aria-label={label}
		aria-expanded={open}
		aria-describedby={popoverId}
		onclick={() => (open = !open)}
		onkeydown={(e) => e.key === 'Escape' && (open = false)}
	>i</button>
	<span class="info-pop" id={popoverId} role="tooltip">{text}</span>
</span>
