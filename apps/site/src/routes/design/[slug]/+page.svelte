<script lang="ts">
	import { allModules, isTemplated } from '@m2m/curriculum';
	import { FIGURES } from '$lib/components/figures';
	import GatedProse from '$lib/components/GatedProse.svelte';
	import SystemMap from '$lib/components/diagram/SystemMap.svelte';
	import DesignPractice from '$lib/components/interactive/DesignPractice.svelte';
	import { exerciseFor } from '$lib/components/interactive/designExercises';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const design = $derived(data.design);
	const meta = $derived(data.meta);
	const graph = $derived(design.graph ?? null);
	// A product design may carry a try-it-yourself exercise, keyed by slug. A
	// component or a pattern has none, and its page renders as it always has.
	const exercise = $derived(exerciseFor(design.slug));
	// A pattern has no map of its own, so it renders the spine, the ladder and the
	// anchors with no hero. Everything with a graph, and every pattern, uses the
	// new template; the rest keep the older prose page.
	const newTemplate = $derived(isTemplated(design));
	const links = $derived(
		design.modules
			.map((id) => allModules.find((m) => m.id === id))
			.filter((m): m is NonNullable<typeof m> => Boolean(m)),
	);

	// A design that names this one as a component it hand-waves gets a backlink,
	// and so does one that leans on it as a pattern. Both lists come from the load.
	const usedBy = $derived(data.usedBy);
	// The designs that hand-wave this component: the breadcrumb back to the design
	// a reader drilled from. A pattern has none, since a pattern is not a node.
	const parents = $derived(data.parents);
	// The design the pager returns to. A component can sit inside several designs,
	// so the first in catalogue order stands in for the one you drilled from.
	const backTo = $derived(parents[0] ?? null);

	const rungName: Record<string, string> = {
		know: 'Know this',
		deeper: 'Go deeper',
		production: 'Production detail',
	};

	// The reading register: three complete ways to read the design. The full read
	// lays out every spine panel; the in-a-hurry read and the from-zero read are
	// authored reads of their own. A design with no authored read for a register
	// shows the full read rather than a thinned subset of it. The choice is
	// remembered.
	let register = $state<'full' | 'hurry' | 'beginner'>('full');

	$effect(() => {
		try {
			const saved = localStorage.getItem('m2m-design-register');
			if (saved === 'full' || saved === 'hurry' || saved === 'beginner') register = saved;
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

	// The register read on screen: the design's authored read when it has one, else
	// null so the spine panels below render (the full read).
	const registerSegs = $derived(
		register === 'hurry' && data.hurry
			? data.hurry.segments
			: register === 'beginner' && data.beginner
				? data.beginner.segments
				: null,
	);
</script>

<svelte:head>
	<title>{design.title} · metal to market</title>
	<meta name="description" content={design.lede} />
</svelte:head>

{#if newTemplate}
	<article class="design">
		<a class="crumb" href="/design">← System design</a>

		{#if parents.length}
			<nav class="part-of" aria-label="Part of">
				<span class="po-label">Part of</span>
				{#each parents as p, i (p.id)}
					<a href={`/design/${p.slug}`}>{p.title}</a>
					{#if i < parents.length - 1}
						<span class="po-sep" aria-hidden="true">/</span>
					{/if}
				{/each}
				<span class="po-sep" aria-hidden="true">/</span>
				<span class="po-here" aria-current="page">{design.title}</span>
			</nav>
		{/if}

		<header class="head">
			<p class="eyebrow">{design.kind}</p>
			<h1>{design.title}</h1>
			<p class="lede">{design.lede}</p>

			<div class="badges">
				<span class="chip">{design.kind}</span>
				<span class="chip">{design.domain}</span>
				<span class="chip">{design.difficulty}</span>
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
				<button
					type="button"
					class:active={register === 'beginner'}
					aria-pressed={register === 'beginner'}
					onclick={() => (register = 'beginner')}>Like I'm new</button
				>
			</div>
			<p class="register-note">
				Three complete reads: the full design, a self-contained summary, or a from-zero walkthrough.
			</p>
		</header>

		<DesignPractice {exercise}>
			{#if graph}
				<div class="hero">
					<SystemMap {graph} />
				</div>
			{/if}

			<div class="spine">
				{#if registerSegs}
					{#each registerSegs as seg, j (j)}
						{#if seg.kind === 'html'}
							<div class="prose"><GatedProse html={seg.html} /></div>
						{:else}
							{@const Fig = FIGURES[seg.slug]}
							{#if Fig}
								<div class="figure-bleed"><Fig /></div>
							{:else}
								<div class="prose"><p><em>Missing figure: {seg.slug}</em></p></div>
							{/if}
						{/if}
					{/each}
				{:else}
					{#each data.panels as panel, i (i)}
						{#if panel.title}
							<section class="panel">
								<h2 id={panel.id}>{panel.title}</h2>
								<div class="panel-body">
									{#each panel.segments as seg, j (j)}
										{#if seg.kind === 'html'}
											<div class="prose"><GatedProse html={seg.html} quizzes={panel.quizzes} /></div>
										{:else}
											{@const Fig = FIGURES[seg.slug]}
											{#if Fig}
												<div class="figure-bleed"><Fig /></div>
											{:else}
												<div class="prose"><p><em>Missing figure: {seg.slug}</em></p></div>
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
									<table class="rung-table">
										<thead>
											<tr><th>Rung</th><th>Seniority</th><th>Detail</th></tr>
										</thead>
										<tbody>
											{#each design.levels as level (level.rung)}
												<tr>
													<td>{rungName[level.rung] ?? level.rung}</td>
													<td class="tabular">{level.seniority}</td>
													<td>{level.text}</td>
												</tr>
											{/each}
										</tbody>
									</table>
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
										{:else}
											<div class="prose"><p><em>Missing figure: {seg.slug}</em></p></div>
										{/if}
									{/if}
								{/each}
							</div>
						{/if}
					{/each}
				{/if}

				{#if usedBy.length}
					<section class="panel used-by">
						<h2>Used by</h2>
						<div class="panel-body">
							<p class="used-by-lede">
								Every design that names this {design.kind === 'pattern' ? 'pattern' : 'component'} in
								its components or patterns.
							</p>
							<ul class="used-by-list">
								{#each usedBy as d (d.id)}
									<li>
										<a href={`/design/${d.slug}`}>
											<span class="ub-title">{d.title}</span>
											<span class="ub-kind">{d.kind}</span>
										</a>
									</li>
								{/each}
							</ul>
						</div>
					</section>
				{/if}
			</div>

			{#if design.finalGraph}
				<section class="panel" aria-label="The full system">
					<h2 id="the-full-system">The full system, as one map</h2>
					<div class="hero">
						<SystemMap graph={design.finalGraph} />
					</div>
				</section>
			{/if}

			<section class="anchors" aria-label="Anchors">
				<div class="anchor anchor-where">
					<h2>Where this runs</h2>
					<p>{design.anchors.whereItRuns}</p>
				</div>
				<div class="anchor anchor-five">
					<h2>Explain it in five sentences</h2>
					<ol>
						{#each design.anchors.explainInFive as line, i (i)}
							<li>{line}</li>
						{/each}
					</ol>
				</div>
				<div class="anchor anchor-failure">
					<h2>The failure that happens in production</h2>
					<p>{design.anchors.productionFailure}</p>
				</div>
				{#if design.anchors.why?.length}
					<div class="anchor anchor-why">
						<h2>Why it is built this way</h2>
						<ul>
							{#each design.anchors.why as line, i (i)}
								<li>{line}</li>
							{/each}
						</ul>
					</div>
				{/if}
			</section>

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

			{#if backTo}
				<nav class="pager" aria-label="Back">
					<a href={`/design/${backTo.slug}`}>← Back to {backTo.title}</a>
				</nav>
			{/if}
		</DesignPractice>
	</article>
{:else}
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
						<div class="prose"><GatedProse html={seg.html} /></div>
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
{/if}

<style>
	.crumb {
		font-size: 0.82rem;
		color: var(--steel);
	}
	.crumb:hover {
		color: var(--signal);
	}

	/* The path back to a design you drilled from. A component can sit inside more
	   than one design, so each parent is a step and the current page closes the
	   trail. Every step is a link except the page you are on. */
	.part-of {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.35rem;
		margin-top: 0.55rem;
		font-size: 0.82rem;
		color: var(--steel);
	}
	.po-label {
		font-family: var(--font-data);
		font-size: 0.7rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.part-of a {
		color: var(--steel);
	}
	.part-of a:hover {
		color: var(--signal);
	}
	.po-sep {
		color: var(--hairline-strong);
	}
	.po-here {
		color: var(--ink);
	}

	/* The backlinks panel: one row per design that names this component or
	   pattern, kept in the spine rather than buried in the rail. */
	.used-by-lede {
		margin: 0 0 0.9rem;
		color: var(--steel);
		font-size: 0.88rem;
		max-width: 40rem;
	}
	.used-by-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: 0.5rem;
	}
	.used-by-list a {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.6rem;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--clock);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.5rem 0.75rem;
	}
	.used-by-list a:hover {
		border-color: var(--signal);
		border-left-color: var(--signal);
	}
	.ub-title {
		font-size: 0.88rem;
		color: var(--ink);
	}
	.ub-kind {
		font-family: var(--font-data);
		font-size: 0.68rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--steel);
	}

	.pager {
		margin-top: 2.4rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
		font-size: 0.88rem;
	}
	.pager a:hover {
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
	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 1rem;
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

	/* The reading register toggle, the same control a module deep dive uses. */
	.register {
		display: inline-flex;
		gap: 2px;
		margin-top: 1rem;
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

	/* The new template: the map is the hero, then one panel per spine section. */
	.hero {
		margin-bottom: 2rem;
	}
	.spine {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		max-width: var(--measure);
	}
	.panel {
		border-top: 1px solid var(--hairline);
		padding-top: 1.3rem;
	}
	.panel h2 {
		font-size: 1.4rem;
		margin: 0 0 0.8rem;
	}
	.panel .prose :global(.plain) {
		margin: 1.1rem 0;
	}
	.intro {
		max-width: var(--measure);
		margin-bottom: 2rem;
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

	.rung-table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 1.1rem;
		font-size: 0.86rem;
	}
	.rung-table th,
	.rung-table td {
		text-align: left;
		padding: 0.5rem 0.7rem;
		border-bottom: 1px solid var(--hairline);
		vertical-align: top;
	}
	.rung-table th {
		font-family: var(--font-data);
		font-size: 0.7rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--steel);
	}
	.rung-table td:first-child {
		font-family: var(--font-data);
		white-space: nowrap;
	}

	.anchors {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 1rem;
		margin-top: 2.4rem;
	}
	.anchor {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem;
	}
	.anchor h2 {
		font-size: 1rem;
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

	.rail {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin-top: 2.4rem;
		max-width: 40rem;
	}

	/* A one-line note that names the three registers as three whole reads, so the
	   toggle does not read as a length filter. */
	.register-note {
		margin: 0.5rem 0 0;
		font-size: 0.82rem;
		color: var(--steel);
		max-width: 40rem;
	}
</style>
