<script lang="ts">
	import '../app.css';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { tracks } from '@m2m/curriculum';
	import { page } from '$app/state';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	let { children } = $props();

	const path = $derived(page.url.pathname);
	const isActive = (href: string) => path === href;

	let searchQ = $state('');
	let searchEl = $state<HTMLInputElement | null>(null);

	function submitSearch(event: SubmitEvent) {
		event.preventDefault();
		const q = searchQ.trim();
		void goto(q ? `/atlas?q=${encodeURIComponent(q)}` : '/atlas');
	}

	function onKey(event: KeyboardEvent) {
		if (event.key !== '/') return;
		const el = event.target as HTMLElement | null;
		const tag = el?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || el?.isContentEditable) return;
		event.preventDefault();
		searchEl?.focus();
	}
</script>

<svelte:window onkeydown={onKey} />

<a class="skip-link" href="#main">Skip to content</a>
<div class="shell">
	<aside class="rail">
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

		<nav class="nav" aria-label="Curriculum">
			<a class="map-link" href="/start" class:active={isActive('/start')} aria-current={isActive('/start') ? 'page' : undefined}>Start here</a>
			<a class="map-link" href="/map" class:active={isActive('/map')} aria-current={isActive('/map') ? 'page' : undefined}>Concept map</a>
			<a class="map-link" href="/journeys" class:active={path.startsWith('/journeys')} aria-current={path.startsWith('/journeys') ? 'page' : undefined}>Journeys</a>
			<a class="map-link" href="/design" class:active={path.startsWith('/design')} aria-current={path.startsWith('/design') ? 'page' : undefined}>System design</a>
			<a class="map-link" href="/build" class:active={path.startsWith('/build')} aria-current={path.startsWith('/build') ? 'page' : undefined}>Build it</a>
			{#each tracks as track (track.id)}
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

	<main id="main" class="content" tabindex="-1">
		{#key path}
			<div in:fade={{ duration: 180 }}>{@render children()}</div>
		{/key}
	</main>
</div>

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
		opacity: 0.72;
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

	@media (max-width: 860px) {
		.shell {
			grid-template-columns: 1fr;
		}
		.rail {
			position: static;
			height: auto;
			max-height: 42vh;
			border-right: 0;
			border-bottom: 1px solid var(--hairline);
		}
		.content {
			padding: 1.5rem 1.1rem 4rem;
		}
	}
</style>
