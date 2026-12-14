<script lang="ts">
	import { page } from '$app/state';

	const links = [
		{ href: '/start', label: 'Start here' },
		{ href: '/map', label: 'The concept map' },
		{ href: '/foundations/bits-and-gates', label: 'The first module' },
	];
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Page not found' : `Error ${page.status}`} · metal to market</title>
</svelte:head>

<header class="head">
	<p class="eyebrow">{page.status === 404 ? 'Not found' : `Error ${page.status}`}</p>

	{#if page.status === 404}
		<h1>This page does not exist</h1>
		<p class="lede">
			The address you asked for does not point to anything on this site. It may have moved, or it
			may never have existed. The three links below lead somewhere real.
		</p>
	{:else}
		<h1>This page could not be shown</h1>
		<p class="lede">
			The server answered with status {page.status}. {page.error?.message ??
				'The request could not be completed.'} The three links below lead somewhere real.
		</p>
	{/if}
</header>

<div class="card onward">
	<p class="eyebrow">Ways onward</p>
	<ul>
		{#each links as l (l.href)}
			<li><a href={l.href}>{l.label}</a></li>
		{/each}
	</ul>
</div>

<style>
	.head {
		margin-bottom: 2rem;
	}
	.head h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.5rem 0 0.8rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-3);
		line-height: 1.5;
		max-width: 44rem;
	}
	.onward {
		max-width: 30rem;
		padding: 0.9rem 1.1rem;
	}
	.onward .eyebrow {
		display: block;
		margin-bottom: 0.55rem;
	}
	.onward ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.onward a {
		font-family: var(--font-data);
		font-size: 0.9rem;
		color: var(--signal);
	}
	.onward a:hover {
		color: var(--ink);
	}
</style>
