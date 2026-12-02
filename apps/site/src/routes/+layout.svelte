<script lang="ts">
	import '../app.css';
	import { fade } from 'svelte/transition';
	import { tracks } from '@m2m/curriculum';
	import { page } from '$app/state';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	let { children } = $props();

	const path = $derived(page.url.pathname);
	const isActive = (href: string) => path === href;
</script>

<div class="shell">
	<aside class="rail">
		<a href="/" class="brand" class:active={path === '/'}>
			<span class="brand-id tabular">m→m</span>
			<span class="brand-name">metal to market</span>
		</a>

		<nav class="nav" aria-label="Curriculum">
			<a class="map-link" href="/start" class:active={isActive('/start')}>Start here</a>
			<a class="map-link" href="/map" class:active={isActive('/map')}>Concept map</a>
			<a class="map-link" href="/journeys" class:active={path.startsWith('/journeys')}>Journeys</a>
			<a class="map-link" href="/design" class:active={path.startsWith('/design')}>System design</a>
			<a class="map-link" href="/build" class:active={path.startsWith('/build')}>Build it</a>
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

	<main class="content">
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
