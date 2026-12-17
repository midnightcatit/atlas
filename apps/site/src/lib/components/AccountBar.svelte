<script lang="ts">
	import { page } from '$app/state';
	import { isAdminPath, isGatedPath } from '$lib/gated';

	type Me = { email: string | null; name: string | null; admin?: boolean };

	let me = $state<Me | null>(null);
	let loaded = $state(false);

	const path = $derived(page.url.pathname);
	// The bar shows on the private pages and on the admin page, which are the
	// only places a session matters.
	const showBar = $derived(isGatedPath(path) || isAdminPath(path));

	// The pages are gated server-side, so this only ever shows the identity of
	// someone who already has a session; the signed-out state is what a person
	// sees if the session has lapsed while the page stayed open. Admin is
	// computed server-side from the allowlist, never trusted from the client.
	$effect(() => {
		if (!showBar) return;
		let cancelled = false;
		fetch('/auth/me', { headers: { accept: 'application/json' } })
			.then((res) => (res.ok ? res.json() : { email: null, name: null }))
			.then((data: Me) => {
				if (cancelled) return;
				me = data;
				loaded = true;
			})
			.catch(() => {
				if (cancelled) return;
				me = { email: null, name: null };
				loaded = true;
			});
		return () => {
			cancelled = true;
		};
	});

	const signedIn = $derived(Boolean(me?.email));
	const isAdmin = $derived(Boolean(me?.admin));
	const loginHref = $derived(`/auth/login?redirect=${encodeURIComponent(path)}`);
</script>

{#if showBar}
	<div class="account">
		{#if signedIn}
			<p class="who">
				Signed in as <span class="email">{me?.email}</span>
			</p>
			{#if isAdmin}
				<a class="action" href="/admin">Admin</a>
			{/if}
			<a class="action" href="/auth/logout">Sign out</a>
		{:else if loaded}
			<a class="action" href={loginHref}>Sign in</a>
		{/if}
	</div>
{/if}

<style>
	.account {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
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
	.action {
		flex: none;
		font-size: 0.72rem;
		color: var(--steel);
	}
	.action:hover {
		color: var(--ink);
	}
</style>
