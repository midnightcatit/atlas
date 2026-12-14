<script lang="ts">
	import { allModules } from '@m2m/curriculum';
	import { FIGURES } from '$lib/components/figures';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const design = $derived(data.design);
	const meta = $derived(data.meta);
	const links = $derived(
		design.modules
			.map((id) => allModules.find((m) => m.id === id))
			.filter((m): m is NonNullable<typeof m> => Boolean(m)),
	);
</script>

<svelte:head>
	<title>{design.title} · metal to market</title>
	<meta name="description" content={design.lede} />
</svelte:head>

<article class="design">
	<a class="crumb" href="/design">← System design</a>

	<header class="head">
		<p class="eyebrow">Design</p>
		<h1>{design.title}</h1>
		<p class="lede">{design.lede}</p>
	</header>

	<div class="module-grid">
		{#if data.headings.length > 1}
			<nav class="outline" aria-label="On this page">
				<p class="eyebrow">On this page</p>
				<ul>
					{#each data.headings as h (h.id)}
						<li class:sub={h.depth === 3}>
							<a href={`#${h.id}`}>{h.text}</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}

		{#if data.segments.length}
			{#each data.segments as seg, i (i)}
				{#if seg.kind === 'html'}
					<div class="prose">{@html seg.html}</div>
				{:else}
					{@const Fig = FIGURES[seg.slug]}
					{#if Fig}
						<div class="figure-bleed"><Fig /></div>
					{/if}
				{/if}
			{/each}
		{:else}
			<div class="prose">
				<div class="empty card">
					<p class="eyebrow">Planned</p>
					<p>This design is on the list but not written yet.</p>
				</div>
			</div>
		{/if}

		<aside class="rail">
			{#if links.length}
				<div class="rail-block">
					<p class="eyebrow">Modules it draws on</p>
					<ul class="links">
						{#each links as m (m.id)}
							<li>
								<a href={`/${m.track.slug}/${m.slug}`}>
									<span class="mid tabular">{m.id}</span>
									{m.title.split(':')[0]}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
			{#if meta?.references?.length}
				<div class="rail-block">
					<p class="eyebrow">References</p>
					<ol class="refs">
						{#each meta.references as ref, i (i)}
							<li>{ref}</li>
						{/each}
					</ol>
				</div>
			{/if}
		</aside>
	</div>
</article>

<style>
	.crumb {
		font-size: 0.82rem;
		color: var(--steel);
	}
	.crumb:hover {
		color: var(--signal);
	}
	.head {
		margin: 1.4rem 0 1.6rem;
		border-bottom: 2px solid var(--clock);
		padding-bottom: 1.3rem;
	}
	.head h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.4rem 0 0.6rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-3);
		line-height: 1.5;
		max-width: 44rem;
		margin: 0;
	}
	.rail-block {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1rem;
	}
	.rail-block .eyebrow {
		display: block;
		margin-bottom: 0.55rem;
	}
	.empty {
		padding: 1.2rem 1.3rem;
	}
	.refs {
		margin: 0;
		padding-left: 1.2rem;
		color: var(--steel);
		font-size: 0.82rem;
	}
	.refs li + li {
		margin-top: 0.35rem;
	}
	.links {
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin: 0;
		padding: 0;
		font-size: 0.85rem;
	}
	.links a {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		color: var(--steel);
	}
	.links a:hover {
		color: var(--signal);
	}
	.mid {
		color: var(--copper);
		font-size: 0.75rem;
	}
</style>
