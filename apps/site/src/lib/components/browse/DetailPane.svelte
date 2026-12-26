<script lang="ts">
	/**
	 * The detail pane: the selected design's map first, then the spine panels one
	 * idea per panel, the three anchors, the deep-dive rungs, and the backlinks.
	 * It is the design template rendered inside the workspace, with a link out to
	 * the canonical prerendered page and an "In a hurry" register that reuses the
	 * module collapse.
	 */
	import { allModules, type Design } from '@m2m/curriculum';
	import type { DesignPanel } from '$lib/design';
	import { FIGURES } from '$lib/components/figures';
	import GatedProse from '$lib/components/GatedProse.svelte';
	import SystemMap from '$lib/components/diagram/SystemMap.svelte';

	let {
		design,
		panels,
		usedBy,
		onOpen,
		onClose,
	}: {
		design: Design;
		panels: DesignPanel[] | null | undefined;
		usedBy: Design[];
		onOpen: (slug: string) => void;
		onClose: () => void;
	} = $props();

	const graph = $derived(design.graph ?? null);
	const links = $derived(
		design.modules
			.map((id) => allModules.find((m) => m.id === id))
			.filter((m): m is NonNullable<typeof m> => Boolean(m)),
	);
	const rungName: Record<string, string> = {
		know: 'Know this',
		deeper: 'Go deeper',
		production: 'Production detail',
	};

	let register = $state<'full' | 'hurry'>('full');
	$effect(() => {
		try {
			const saved = localStorage.getItem('m2m-design-register');
			if (saved === 'full' || saved === 'hurry') register = saved;
		} catch {
			// Storage can be unavailable; the default stands.
		}
	});
	$effect(() => {
		try {
			localStorage.setItem('m2m-design-register', register);
		} catch {
			// Same deal on write.
		}
	});
</script>

<article class="detail" class:in-a-hurry={register === 'hurry'}>
	<header class="head">
		<div class="head-top">
			<p class="eyebrow">{design.kind}</p>
			<button type="button" class="back" onclick={onClose}>← Back to catalogue</button>
		</div>
		<h2 class="title" tabindex="-1">{design.title}</h2>
		<p class="lede">{design.lede}</p>

		<div class="badges">
			<span class="chip">{design.kind}</span>
			<span class="chip">{design.domain}</span>
			<span class="chip">{design.difficulty}</span>
			<a class="open-page" href={`/design/${design.slug}`}>Open the full page</a>
		</div>

		<div class="register" role="group" aria-label="Reading register">
			<button
				type="button"
				class:active={register === 'full'}
				aria-pressed={register === 'full'}
				onclick={() => (register = 'full')}>Full read</button
			>
			<button
				type="button"
				class:active={register === 'hurry'}
				aria-pressed={register === 'hurry'}
				onclick={() => (register = 'hurry')}>In a hurry</button
			>
		</div>
	</header>

	{#if graph}
		<div class="hero">
			<SystemMap {graph} />
		</div>
	{/if}

	<div class="spine">
		{#each panels ?? [] as panel, i (i)}
			{#if panel.title}
				<section class="panel">
					<h3 id={panel.id}>{panel.title}</h3>
					<div class="panel-body">
						{#each panel.segments as seg, j (j)}
							{#if seg.kind === 'html'}
								<div class="prose"><GatedProse html={seg.html} quizzes={panel.quizzes} /></div>
							{:else}
								{@const Fig = FIGURES[seg.slug]}
								{#if Fig}
									<div class="figure-bleed"><Fig /></div>
								{/if}
							{/if}
						{/each}
					</div>

					{#if /deep dive/i.test(panel.title)}
						<ol class="ladder">
							{#each design.levels as level (level.rung)}
								<li class="rung" class:rung-long={level.rung !== 'know'}>
									<div class="rung-head">
										<span class="rung-name">{rungName[level.rung] ?? level.rung}</span>
										<span class="chip seniority">{level.seniority}</span>
									</div>
									<p class="rung-text">{level.text}</p>
								</li>
							{/each}
						</ol>
					{/if}
				</section>
			{:else}
				<div class="intro">
					{#each panel.segments as seg, j (j)}
						{#if seg.kind === 'html'}
							<div class="prose"><GatedProse html={seg.html} quizzes={panel.quizzes} /></div>
						{:else}
							{@const Fig = FIGURES[seg.slug]}
							{#if Fig}
								<div class="figure-bleed"><Fig /></div>
							{/if}
						{/if}
					{/each}
				</div>
			{/if}
		{/each}

		{#if panels !== undefined && !panels?.length}
			<div class="prose">
				<p class="planned">
					This design is on the list but not written yet. The map above is what exists so far.
				</p>
			</div>
		{/if}
	</div>

	{#if design.finalGraph}
		<section class="panel final-map" aria-label="The full system">
			<h3 id="the-full-system">The full system, as one map</h3>
			<div class="hero">
				<SystemMap graph={design.finalGraph} />
			</div>
		</section>
	{/if}

	<section class="anchors" aria-label="Anchors">
		<div class="anchor anchor-where">
			<h3>Where this runs</h3>
			<p>{design.anchors.whereItRuns}</p>
		</div>
		<div class="anchor anchor-five">
			<h3>Explain it in five sentences</h3>
			<ol>
				{#each design.anchors.explainInFive as line, i (i)}
					<li>{line}</li>
				{/each}
			</ol>
		</div>
		<div class="anchor anchor-failure">
			<h3>The failure that happens in production</h3>
			<p>{design.anchors.productionFailure}</p>
		</div>
	</section>

	{#if usedBy.length || links.length}
		<aside class="backlinks">
			{#if usedBy.length}
				<div class="block">
					<p class="eyebrow">Used by</p>
					<ul>
						{#each usedBy as d (d.slug)}
							<li>
								<button type="button" onclick={() => onOpen(d.slug)}>{d.title}</button>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
			{#if links.length}
				<div class="block">
					<p class="eyebrow">Modules it draws on</p>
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
				</div>
			{/if}
		</aside>
	{/if}
</article>

<style>
	.detail {
		max-width: 52rem;
	}
	.head {
		border-bottom: 2px solid var(--clock);
		padding-bottom: 1.1rem;
		margin-bottom: 1.6rem;
	}
	.head-top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}
	.back {
		border: 0;
		background: transparent;
		padding: 0;
		font-size: 0.8rem;
		color: var(--steel);
		cursor: pointer;
	}
	.back:hover {
		color: var(--signal);
	}
	.title {
		font-size: var(--t-5);
		letter-spacing: -0.02em;
		margin: 0.4rem 0 0.5rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-2);
		line-height: 1.5;
		margin: 0;
	}
	.badges {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.9rem;
	}
	.open-page {
		font-size: 0.8rem;
		color: var(--signal);
	}
	.open-page:hover {
		text-decoration: underline;
	}

	.register {
		display: inline-flex;
		gap: 2px;
		margin-top: 0.9rem;
		padding: 2px;
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
	}
	.register button {
		border: 0;
		background: transparent;
		border-radius: 999px;
		padding: 0.25rem 0.85rem;
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--steel);
		cursor: pointer;
	}
	.register button:hover {
		color: var(--ink);
	}
	.register button.active {
		background: var(--ink);
		color: var(--substrate);
	}

	.hero {
		margin-bottom: 2rem;
	}
	.spine {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}
	.panel {
		border-top: 1px solid var(--hairline);
		padding-top: 1.2rem;
	}
	.panel h3 {
		font-size: 1.35rem;
		margin: 0 0 0.8rem;
	}
	.intro {
		margin-bottom: 1.6rem;
	}
	.planned {
		color: var(--steel);
	}

	/* The full system map, the same panel the design's own page carries, sits
	   after the spine and before the anchors. */
	.final-map {
		margin-top: 2rem;
	}

	.ladder {
		list-style: none;
		margin: 1.2rem 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.rung {
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--clock);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.7rem 0.9rem;
	}
	.rung-head {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.25rem;
	}
	.rung-name {
		font-family: var(--font-data);
		font-size: 0.72rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.seniority {
		border-color: color-mix(in oklab, var(--clock) 40%, var(--hairline-strong));
		color: color-mix(in oklab, var(--clock) 62%, var(--ink));
	}
	.rung-text {
		margin: 0;
		font-size: 0.92rem;
		line-height: 1.6;
	}

	.anchors {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 1rem;
		margin-top: 2.2rem;
	}
	.anchor {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem;
	}
	.anchor h3 {
		font-size: 0.98rem;
		margin: 0 0 0.5rem;
	}
	.anchor p,
	.anchor ol {
		margin: 0;
		padding-left: 1.1rem;
		font-size: 0.9rem;
		line-height: 1.6;
	}
	.anchor p {
		padding-left: 0;
	}
	.anchor-five {
		border-left: 3px solid var(--clock);
	}
	.anchor-failure {
		border-left: 3px solid var(--copper);
	}

	.backlinks {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 2rem;
	}
	.block {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1rem;
		min-width: 14rem;
	}
	.block .eyebrow {
		display: block;
		margin-bottom: 0.5rem;
	}
	.block ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.85rem;
	}
	.block button,
	.block a {
		border: 0;
		background: transparent;
		padding: 0;
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		font: inherit;
		font-size: 0.85rem;
		text-align: left;
		color: var(--steel);
		cursor: pointer;
	}
	.block button:hover,
	.block a:hover {
		color: var(--signal);
	}
	.mid {
		color: var(--copper);
		font-size: 0.75rem;
	}

	/* "In a hurry": keep the map, the spine headings, the Know-this rung, the
	   five-sentence explainer and the failure anchor; drop the rest. */
	.in-a-hurry .panel-body,
	.in-a-hurry .rung-long,
	.in-a-hurry .anchor-where {
		display: none;
	}
</style>
