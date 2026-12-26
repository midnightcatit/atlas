<script lang="ts">
	import '../app.css';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import AccountControl from '$lib/components/AccountControl.svelte';
	import Gate from '$lib/components/Gate.svelte';
	import TermModalHost from '$lib/components/term/TermModalHost.svelte';
	import { session } from '$lib/session.svelte';
	import { visibleTracks } from '$lib/visible';

	let { children } = $props();

	const path = $derived(page.url.pathname);
	const isActive = (href: string) => path === href;

	// The rail shows only the modules the reader may open; a private one comes
	// back only when the session meets its page's tier, so the runtime track stays
	// hidden from an allowed reader who is not an admin.
	const navTracks = $derived(visibleTracks(session));

	let searchQ = $state('');
	let searchEl = $state<HTMLInputElement | null>(null);

	function submitSearch(event: SubmitEvent) {
		event.preventDefault();
		const q = searchQ.trim();
		void goto(q ? `/atlas?q=${encodeURIComponent(q)}` : '/atlas');
	}

	function onKey(event: KeyboardEvent) {
		if (event.key === 'Escape' && navOpen) {
			closeNav();
			return;
		}
		if (event.key !== '/') return;
		const el = event.target as HTMLElement | null;
		const tag = el?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || el?.isContentEditable) return;
		event.preventDefault();
		searchEl?.focus();
	}

	// On a phone the rail is a drawer: it slides in over the page and closes on
	// navigation, on the scrim, or on Escape.
	let navOpen = $state(false);
	let railEl = $state<HTMLElement | null>(null);
	let navToggleEl = $state<HTMLButtonElement | null>(null);

	function toggleNav() {
		navOpen = !navOpen;
		if (navOpen) {
			queueMicrotask(() => railEl?.querySelector<HTMLElement>('a, button')?.focus());
		} else {
			navToggleEl?.focus();
		}
	}

	function closeNav() {
		if (!navOpen) return;
		navOpen = false;
		navToggleEl?.focus();
	}

	$effect(() => {
		void path;
		navOpen = false;
	});
</script>

<svelte:window onkeydown={onKey} />

<a class="skip-link" href="#main">Skip to content</a>
<div class="shell">
	<div class="topbar">
		<button
			bind:this={navToggleEl}
			type="button"
			class="nav-toggle"
			aria-expanded={navOpen}
			aria-controls="site-rail"
			onclick={toggleNav}
		>
			<svg
				width="15"
				height="15"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg
			>
			Contents
		</button>
		<a href="/" class="topbar-brand tabular">m→m</a>
	</div>
	<aside class="rail" id="site-rail" class:open={navOpen} bind:this={railEl}>
		<a href="/" class="brand" class:active={path === '/'}>
			<span class="brand-id tabular">m→m</span>
			<span class="brand-name">metal to market</span>
		</a>

		<form class="search" onsubmit={submitSearch} role="search" aria-label="Search the site">
			<input
				bind:this={searchEl}
				bind:value={searchQ}
				type="search"
				name="q"
				placeholder="Search the site"
				aria-label="Search the whole site"
				autocomplete="off"
				spellcheck="false"
			/>
			<kbd class="hint" aria-hidden="true">/</kbd>
		</form>

		<div class="rail-account">
			<AccountControl />
		</div>

		<nav class="nav" aria-label="Curriculum">
			<a
				class="map-link"
				href="/start"
				class:active={isActive('/start')}
				aria-current={isActive('/start') ? 'page' : undefined}>Start here</a
			>
			<a
				class="map-link"
				href="/journeys"
				class:active={path.startsWith('/journeys')}
				aria-current={path.startsWith('/journeys') ? 'page' : undefined}>Journeys</a
			>
			<a
				class="map-link"
				href="/design"
				class:active={path.startsWith('/design')}
				aria-current={path.startsWith('/design') ? 'page' : undefined}>System design</a
			>
			<a
				class="map-link"
				href="/build"
				class:active={path.startsWith('/build')}
				aria-current={path.startsWith('/build') ? 'page' : undefined}>Build it</a
			>
			<a
				class="map-link"
				href="/atlas"
				class:active={isActive('/atlas')}
				aria-current={isActive('/atlas') ? 'page' : undefined}>Atlas</a
			>
			<a
				class="map-link"
				href="/glossary"
				class:active={isActive('/glossary')}
				aria-current={isActive('/glossary') ? 'page' : undefined}>Glossary</a
			>
			<a
				class="map-link"
				href="/review"
				class:active={isActive('/review')}
				aria-current={isActive('/review') ? 'page' : undefined}>Review</a
			>
			<a
				class="map-link"
				href="/practice"
				class:active={isActive('/practice')}
				aria-current={isActive('/practice') ? 'page' : undefined}>Practice</a
			>
			<a
				class="map-link secondary"
				href="/map"
				class:active={isActive('/map')}
				aria-current={isActive('/map') ? 'page' : undefined}>Concept map</a
			>
			{#each navTracks as track (track.id)}
				<div class="group">
					<p class="eyebrow group-label">{track.title}</p>
					<ul>
						{#each track.modules as m (m.id)}
							{@const href = `/${track.slug}/${m.slug}`}
							<li>
								<a
									{href}
									class="mod"
									class:active={isActive(href)}
									class:stub={m.status === 'stub'}
									aria-current={isActive(href) ? 'page' : undefined}
								>
									<span class="mod-id tabular">{m.id}</span>
									<span class="mod-title">{m.title.split(':')[0]}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</nav>

		<div class="rail-foot">
			<ThemeToggle />
		</div>
	</aside>

	{#if navOpen}
		<button type="button" class="scrim" aria-label="Close the contents" onclick={closeNav}></button>
	{/if}

	<main id="main" class="content" tabindex="-1">
		{#key path}
			<div in:fade={{ duration: 180 }}>
				<Gate {path}>{@render children()}</Gate>
			</div>
		{/key}
	</main>
</div>

<TermModalHost />

<style>
	.shell {
		display: grid;
		grid-template-columns: var(--rail) minmax(0, 1fr);
		min-height: 100vh;
	}

	.rail {
		position: sticky;
		top: 0;
		align-self: start;
		height: 100vh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 1.1rem 0.9rem 1rem;
		border-right: 1px solid var(--hairline);
		background: color-mix(in oklab, var(--die) 70%, transparent);
		backdrop-filter: blur(6px);
	}

	.brand {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		padding: 0.2rem 0.4rem 0.6rem;
	}
	.brand-id {
		font-size: 1rem;
		font-weight: 700;
		color: var(--signal);
	}
	.brand-name {
		font-family: var(--font-display);
		font-size: 0.82rem;
		letter-spacing: 0.02em;
		color: var(--steel);
	}

	/* The search lands on the atlas, which holds every named thing on the site.
	   The / hint is decoration: the shortcut is wired on the window. */
	.search {
		position: relative;
		margin: 0.1rem 0.2rem 0.7rem;
	}
	.search input {
		width: 100%;
		padding: 0.42rem 2rem 0.42rem 0.6rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		color: var(--ink);
		font: inherit;
		font-size: 0.85rem;
	}
	.search input::placeholder {
		color: var(--steel);
	}
	.search input:focus-visible {
		outline: 2px solid var(--signal);
		outline-offset: 1px;
		border-color: var(--hairline-strong);
	}
	.search .hint {
		position: absolute;
		right: 0.5rem;
		top: 50%;
		transform: translateY(-50%);
		font-family: var(--font-data);
		font-size: 0.7rem;
		color: var(--steel);
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0 0.3rem;
		pointer-events: none;
	}

	/* The account control sits under the search and pins to the top of the rail,
	   so the email and the Admin and Sign out links stay in reach while the nav
	   below scrolls. It bleeds the rail's padding, with a hairline to separate it
	   from the modules sliding under it. */
	.rail-account {
		position: sticky;
		top: 0;
		z-index: 3;
		margin: 0 -0.9rem 0.4rem;
		padding: 0.35rem 0.9rem 0.5rem;
		background: var(--die);
		border-bottom: 1px solid var(--hairline);
	}

	.nav {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		flex: 1;
	}
	.group-label {
		padding: 0 0.4rem 0.35rem;
	}
	.group ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.map-link {
		display: block;
		padding: 0.3rem 0.4rem;
		border-radius: 6px;
		font-size: 0.86rem;
		color: var(--steel);
	}
	.map-link:hover,
	.map-link.active {
		color: var(--ink);
		background: var(--wash);
	}
	/* The concept map is an orientation aid, not a place to read, so it sits
	   last and reads a touch quieter than the reading entries above it. */
	.map-link.secondary {
		font-size: 0.8rem;
		color: var(--steel);
		border-top: 1px solid var(--hairline);
		border-radius: 0 0 6px 6px;
		padding-top: 0.55rem;
		margin-top: 0.35rem;
	}

	.mod {
		display: flex;
		gap: 0.55rem;
		align-items: baseline;
		padding: 0.28rem 0.4rem;
		border-radius: 6px;
		color: var(--steel);
	}
	.mod:hover {
		color: var(--ink);
		background: var(--sunken);
	}
	.mod.active {
		color: var(--ink);
		background: var(--wash);
	}
	.mod.stub .mod-title {
		/* Solid steel, no opacity: a translucent drop fell under AA contrast. */
		color: var(--steel);
	}
	.mod-id {
		font-size: 0.72rem;
		color: var(--copper);
	}
	.mod-title {
		font-size: 0.84rem;
		line-height: 1.3;
	}

	.rail-foot {
		padding: 0.4rem;
	}

	.content {
		min-width: 0;
		padding: 2rem clamp(1rem, 4vw, 3.5rem) 5rem;
	}

	/* The contents bar is a phone-and-narrow-tablet fixture only. */
	.topbar {
		display: none;
	}

	@media (max-width: 860px) {
		.shell {
			grid-template-columns: 1fr;
		}
		.topbar {
			position: sticky;
			top: 0;
			z-index: 30;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.6rem;
			padding: 0.5rem 0.8rem;
			border-bottom: 1px solid var(--hairline);
			background: var(--substrate);
		}
		.nav-toggle {
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
			padding: 0.4rem 0.75rem;
			border: 1px solid var(--hairline-strong);
			border-radius: 999px;
			background: var(--die);
			color: var(--ink);
			font: inherit;
			font-size: 0.85rem;
			cursor: pointer;
		}
		.topbar-brand {
			font-weight: 700;
			font-size: 0.95rem;
			color: var(--signal);
			text-decoration: none;
		}
		/* The rail slides in as a drawer and owns the gesture while open. */
		.rail {
			position: fixed;
			inset: 0 auto 0 0;
			z-index: 50;
			width: min(19rem, 86vw);
			height: 100dvh;
			max-height: none;
			overflow-y: auto;
			border-right: 1px solid var(--hairline);
			background: var(--substrate);
			transform: translateX(-102%);
			transition: transform var(--dur-2) var(--ease-standard);
		}
		.rail.open {
			transform: none;
		}
		.scrim {
			position: fixed;
			inset: 0;
			z-index: 40;
			border: 0;
			padding: 0;
			background: color-mix(in oklab, var(--ink) 45%, transparent);
			cursor: default;
		}
		.content {
			padding: 1.5rem 1.1rem 4rem;
		}
	}
</style>
