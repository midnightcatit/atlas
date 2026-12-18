<script lang="ts">
	import { journeys } from '@m2m/curriculum';
</script>

<svelte:head>
	<title>Journeys · metal to market</title>
	<meta
		name="description"
		content="Four journeys: a SaaS request, a trading tick, a prompt, and one click followed through every layer."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Cross-cutting</p>
	<h1>Journeys</h1>
	<p class="lede">
		The spine is depth: nine layers, one at a time. These are breadth. Each journey follows one
		request, or one click, from the electricity in the silicon up to the screen, through the
		managed services a real system runs on, and links back to the modules that explain each stage.
	</p>
</header>

<ul class="list">
	{#each journeys as j (j.id)}
		<li>
			<a href={`/journeys/${j.slug}`}>
				<h2>{j.title}</h2>
				<p class="app">{j.app}</p>
				<p class="lede-line">{j.lede}</p>
				<span class="go">Open the journey →</span>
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
		max-width: 42rem;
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
	.app {
		margin: 0.4rem 0 0.3rem;
		color: var(--ink);
		font-size: 0.95rem;
	}
	.lede-line {
		margin: 0 0 0.6rem;
		color: var(--steel);
		font-size: 0.9rem;
		max-width: 44rem;
	}
	.go {
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--signal);
	}
</style>
