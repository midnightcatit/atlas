<script lang="ts">
	import { page } from '$app/state';
	import { session } from '$lib/session.svelte';

	/**
	 * The account control, always in the rail footer. Signed out it is a quiet
	 * "Sign in"; signed in it shows the email, the Admin link for an admin, and a
	 * Sign out. The links force a full page load, because /auth/* is handled by
	 * the Worker, not the client router, and both flows return to the site with a
	 * new cookie.
	 */
	$effect(() => {
		session.load();
	});

	const path = $derived(page.url.pathname);
	const loginHref = $derived(`/auth/login?redirect=${encodeURIComponent(path)}`);
</script>

<div class="account">
	{#if session.email}
		<p class="who">
			Signed in as
			<span class="email">{session.email}</span>
		</p>
		<div class="actions">
			{#if session.admin}
				<a class="action" href="/admin" data-sveltekit-reload>Admin</a>
			{/if}
			<a class="action" href="/auth/logout" data-sveltekit-reload>Sign out</a>
		</div>
	{:else if session.ready}
		<a class="action signin" href={loginHref} data-sveltekit-reload>Sign in</a>
	{/if}
</div>

<style>
	.account {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
		min-height: 1.4rem;
		padding: 0.5rem 0.4rem 0.2rem;
		border-top: 1px solid var(--hairline);
	}
	.who {
		margin: 0;
		font-size: 0.72rem;
		color: var(--steel);
	}
	.email {
		font-family: var(--font-data);
		font-size: 0.68rem;
		color: var(--copper);
		word-break: break-all;
	}
	.actions {
		display: flex;
		gap: 0.7rem;
		flex: none;
	}
	.action {
		font-size: 0.72rem;
		color: var(--steel);
	}
	.action:hover {
		color: var(--ink);
	}
	.signin {
		margin-left: auto;
	}
</style>
