<script lang="ts">
	import { redactGatedLinks } from '$lib/gated';
	import { session } from '$lib/session.svelte';

	/**
	 * Rendered prose with the private pages held back. Content is authored in the
	 * repo and can link a private page in its own words (the runtime intro lists
	 * the whole track), so every prose block goes through here and a reader
	 * without a session never has the page named to them. When the session is
	 * allowed, the prose renders as written.
	 */
	let { html }: { html: string } = $props();
</script>

{#if session.allowed}
	{@html html}
{:else}
	{@html redactGatedLinks(html)}
{/if}
