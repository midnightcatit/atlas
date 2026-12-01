<script lang="ts">
	import { allModules } from '@m2m/curriculum';
	import { FIGURES } from '$lib/components/figures';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const project = $derived(data.project);
	const meta = $derived(data.meta);
	const links = $derived(
		project.modules
			.map((id) => allModules.find((m) => m.id === id))
			.filter((m): m is NonNullable<typeof m> => Boolean(m)),
	);
</script>

<svelte:head>
	<title>{project.title} · metal to market</title>
	<meta name="description" content={project.lede} />
</svelte:head>

<article class="project">
	<a class="crumb" href="/build">← Build it</a>

	<header class="head">
		<p class="eyebrow">Project</p>
		<h1>{project.title}</h1>
		<p class="lede">{project.lede}</p>
	</header>

	{#if data.segments.length}
		{#each data.segments as seg, i (i)}
			{#if seg.kind === 'html'}
				<div class="prose">{@html seg.html}</div>
			{:else}
				{@const Fig = FIGURES[seg.slug]}
				{#if Fig}
					<Fig />
				{/if}
			{/if}
		{/each}
	{:else}
		<div class="empty card">
			<p class="eyebrow">Planned</p>
			<p>This project is on the list but not written yet.</p>
		</div>
	{/if}

	{#if meta?.references?.length}
		<section class="refs">
			<p class="eyebrow">References</p>
			<ol>
				{#each meta.references as ref, i (i)}
					<li>{ref}</li>
				{/each}
			</ol>
		</section>
	{/if}

	{#if links.length}
		<section class="links">
			<p class="eyebrow">Modules this project draws on</p>
			<ul>
				{#each links as m (m.id)}
					<li>
						<a href={`/${m.track.slug}/${m.slug}`}>
							<span class="mid tabular">{m.id}</span>
							{m.title.split(':')[0]}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</article>

<style>
	.project {
		max-width: 52rem;
	}
	.crumb {
		font-size: 0.82rem;
		color: var(--steel);
	}
	.crumb:hover {
		color: var(--signal);
	}
	.head {
		margin: 1.4rem 0 1.6rem;
		border-bottom: 2px solid var(--signal);
		padding-bottom: 1.3rem;
	}
	.head h1 {
		font-size: clamp(1.6rem, 3.4vw, 2.3rem);
		margin: 0.4rem 0 0.6rem;
	}
	.lede {
		color: var(--steel);
		font-size: 1.02rem;
		max-width: 44rem;
	}
	.empty {
		padding: 1.2rem 1.3rem;
	}
	.refs {
		margin-top: 2.4rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
	}
	.refs ol {
		margin: 0.6rem 0 0;
		padding-left: 1.2rem;
		color: var(--steel);
		font-size: 0.9rem;
	}
	.links {
		margin-top: 2.4rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
	}
	.links ul {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.6rem 0 0;
		padding: 0;
	}
	.links a {
		display: inline-flex;
		gap: 0.5rem;
		align-items: baseline;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.25rem 0.8rem;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.links a:hover {
		color: var(--ink);
		border-color: var(--signal);
	}
	.mid {
		color: var(--copper);
		font-size: 0.75rem;
	}
</style>
