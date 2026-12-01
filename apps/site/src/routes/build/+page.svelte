<script lang="ts">
	import { allModules, projects } from '@m2m/curriculum';

	const titleOf = (id: string) =>
		allModules.find((m) => m.id === id)?.title.split(':')[0] ?? id;
</script>

<svelte:head>
	<title>Build it · metal to market</title>
	<meta
		name="description"
		content="Guided, end-to-end builds that tie the spine together: a URL shortener, a key-value store, a compiler, a matching engine, an inference service."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Hands-on</p>
	<h1>Build it</h1>
	<p class="lede">
		The spine teaches how the machine works and the journeys show how real systems fit together. A
		project is where you build the system yourself, one module at a time, and end with something
		running that you understand from the wire up.
	</p>
</header>

<ul class="list">
	{#each projects as p (p.id)}
		<li>
			<a href={`/build/${p.slug}`}>
				<h2>{p.title}</h2>
				<p class="lede-line">{p.lede}</p>
				<span class="mods">Draws on {p.modules.map(titleOf).join(', ')}</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.head {
		max-width: 46rem;
		margin-bottom: 2rem;
	}
	.head h1 {
		font-size: clamp(1.8rem, 4vw, 2.6rem);
		margin: 0.5rem 0 0.7rem;
	}
	.lede {
		color: var(--steel);
		max-width: 44rem;
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}
	.list a {
		display: block;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--signal);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.1rem 1.2rem;
	}
	.list a:hover {
		border-color: var(--signal);
	}
	.list h2 {
		font-size: 1.2rem;
	}
	.lede-line {
		margin: 0.4rem 0 0.5rem;
		color: var(--steel);
		font-size: 0.92rem;
		max-width: 44rem;
	}
	.mods {
		font-family: var(--font-data);
		font-size: 0.74rem;
		color: var(--copper);
	}
</style>
