<script lang="ts">
	import { allModules, designs } from '@m2m/curriculum';

	const titleOf = (id: string) => allModules.find((m) => m.id === id)?.title.split(':')[0] ?? id;
</script>

<svelte:head>
	<title>System design · metal to market</title>
	<meta
		name="description"
		content="Classic design-a-system problems worked through: requirements, API, data model, scaling, and failure modes, linked back to the modules."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Reasoning</p>
	<h1>System design</h1>
	<p class="lede">
		Take a problem the way it is asked in an interview or a design review, and work it end to end:
		requirements first, then the API, the data model, how it scales, and how it fails. No code, just
		the shape, with the parts linked back to the modules that explain the machinery.
	</p>
</header>

<ul class="list">
	{#each designs as d (d.id)}
		<li>
			<a href={`/design/${d.slug}`}>
				<h2>{d.title}</h2>
				<p class="lede-line">{d.lede}</p>
				<span class="mods">Draws on {d.modules.map(titleOf).join(', ')}</span>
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
		border-left: 3px solid var(--clock);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1.1rem 1.2rem;
	}
	.list a:hover {
		border-color: var(--clock);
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
