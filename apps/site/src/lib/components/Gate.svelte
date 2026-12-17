<script lang="ts">
	import type { Snippet } from 'svelte';
	import { isGatedPath } from '$lib/gated';
	import { session } from '$lib/session.svelte';

	/**
	 * The client side of the gate. A client-side navigation never reaches the
	 * Worker, so this is what stops a private page showing to a reader without a
	 * session: it wraps the page content once, in the layout, and renders the
	 * sign-in screen in its place when the route is private and the session is
	 * absent or not allowed. One wrapper covers every gated route, so a new one
	 * needs no per-page work.
	 */
	let { path, children }: { path: string; children: Snippet } = $props();

	$effect(() => {
		session.load();
	});

	const gated = $derived(isGatedPath(path));
	// Unknown while the one fetch is in flight: show neither the content nor a
	// flash of it until the answer is in.
	const pending = $derived(gated && !session.ready);
	const blocked = $derived(gated && session.ready && !session.allowed);
	const loginHref = $derived(`/auth/login?redirect=${encodeURIComponent(path)}`);
</script>

{#if blocked}
	<section class="gate" aria-labelledby="gate-title">
		<p class="eyebrow">Private</p>
		<h1 id="gate-title">This page is private</h1>
		<p class="lede">
			It is open to a signed-in reader on the list. Sign in with the Google account that has access,
			and you will come straight back here.
		</p>
		<a class="signin" href={loginHref} data-sveltekit-reload>Sign in with Google</a>
	</section>
{:else if pending}
	<div class="pending" aria-hidden="true"></div>
{:else}
	{@render children()}
{/if}

<style>
	.gate {
		max-width: 34rem;
		margin: 3rem auto 0;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--signal);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.4rem 1.5rem 1.6rem;
	}
	.gate h1 {
		font-size: var(--t-4);
		margin: 0.4rem 0 0.7rem;
	}
	.lede {
		color: var(--steel);
		line-height: 1.55;
		margin: 0 0 1.3rem;
	}
	.signin {
		display: inline-block;
		background: var(--ink);
		color: var(--die);
		border-radius: 999px;
		padding: 0.55rem 1.15rem;
		font-size: 0.9rem;
		font-weight: 500;
	}
	.signin:hover {
		color: var(--die);
	}
	/* A quiet placeholder sized to hold the space, so nothing of the page shows
	   while the session is fetched. */
	.pending {
		min-height: 1px;
	}
</style>
