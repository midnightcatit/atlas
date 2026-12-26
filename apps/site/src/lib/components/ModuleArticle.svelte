<script lang="ts">
	import SignalStrip from '$lib/components/SignalStrip.svelte';
	import InfoButton from '$lib/components/InfoButton.svelte';
	import GatedProse from '$lib/components/GatedProse.svelte';
	import { FIGURES } from '$lib/components/figures';
	import { trackColor } from '$lib/tokens';
	import { session } from '$lib/session.svelte';
	import {
		loadGatedDoc,
		type Doc,
		type Heading,
		type Quiz,
		type RegisterRead,
		type Segment,
	} from '$lib/content';
	import { splitSections } from '$lib/render';
	import type { DocMeta } from '$lib/frontmatter';
	import { findModule, type PlacedModule } from '@m2m/curriculum';
	import { visibleModules, visibleNeighbours } from '$lib/visible';

	/**
	 * The module page body. A public module arrives fully rendered from the
	 * prerender (segments, headings, meta). A gated module arrives empty and with
	 * `gated`, and this fetches the content from the Worker once the session
	 * allows it, then renders it with the same pipeline, so the page looks the
	 * same whether it was prerendered or fetched.
	 */
	let {
		mod,
		meta = null,
		segments = [],
		headings = [],
		quizzes = [],
		hurry = null,
		beginner = null,
		gated = false,
	}: {
		mod: PlacedModule;
		meta?: DocMeta | null;
		segments?: Segment[];
		headings?: Heading[];
		quizzes?: Quiz[];
		hurry?: RegisterRead | null;
		beginner?: RegisterRead | null;
		gated?: boolean;
	} = $props();

	let fetched = $state<Doc | null>(null);
	let failed = $state(false);

	$effect(() => {
		if (!gated || fetched || failed || !session.allowed) return;
		let cancelled = false;
		loadGatedDoc(mod.track.slug, mod.slug)
			.then((doc) => {
				if (cancelled) return;
				if (doc) fetched = doc;
				else failed = true;
			})
			.catch(() => {
				if (!cancelled) failed = true;
			});
		return () => {
			cancelled = true;
		};
	});

	const viewMeta = $derived(gated ? (fetched?.meta ?? null) : meta);
	const viewSegments = $derived(gated ? (fetched?.segments ?? []) : segments);
	const viewHeadings = $derived(gated ? (fetched?.headings ?? []) : headings);
	const viewQuizzes = $derived(gated ? (fetched?.quizzes ?? []) : quizzes);
	// The two authored register reads, public or fetched the same way. Each is null
	// when the module has no block for that register.
	const viewHurry = $derived(gated ? (fetched?.hurry ?? null) : hurry);
	const viewBeginner = $derived(gated ? (fetched?.beginner ?? null) : beginner);

	// The pager walks the modules the reader may see, so it never names a private
	// neighbour.
	const nav = $derived(visibleNeighbours(session, mod.id));
	const hue = $derived(trackColor(mod.track.slug));
	const labDir = $derived(mod.lab ?? `${mod.id}-${mod.slug}`);

	// The floor this module stands on. A gated prerequisite is named only to a
	// reader whose session allows it, so "Read first" never leaks a private page.
	const prerequisites = $derived.by(() => {
		const visible = new Set(visibleModules(session).map((m) => m.id));
		return (mod.requires ?? [])
			.map((id) => findModule(id))
			.filter((m): m is PlacedModule => m != null && visible.has(m.id));
	});

	const langLabel: Record<string, string> = {
		c: 'C',
		cpp: 'C++',
		rust: 'Rust',
		python: 'Python',
	};

	// The reading register. Three complete ways to read the module: the full deep
	// dive, the in-a-hurry summary, or the from-zero walkthrough. The last two are
	// authored reads of their own; when a module has no block for a register, that
	// register shows the full read rather than a thinned subset of it. The choice
	// is remembered.
	let register = $state<'full' | 'hurry' | 'beginner'>('full');

	$effect(() => {
		try {
			const saved = localStorage.getItem('m2m-register');
			if (saved === 'full' || saved === 'hurry' || saved === 'beginner') register = saved;
			// Older stored choices map onto the renamed registers.
			else if (saved === 'plain') register = 'hurry';
			else if (saved === 'new') register = 'beginner';
		} catch {
			// Storage can be unavailable; the default stands.
		}
	});

	$effect(() => {
		try {
			localStorage.setItem('m2m-register', register);
		} catch {
			// Same deal on write.
		}
	});

	// The read on screen: the register's authored read when it has one, otherwise
	// the full read. A register read carries no quizzes, so it shows none.
	const activeSegments = $derived(
		register === 'hurry' && viewHurry
			? viewHurry.segments
			: register === 'beginner' && viewBeginner
				? viewBeginner.segments
				: viewSegments,
	);
	const activeQuizzes = $derived(register === 'full' ? viewQuizzes : []);

	// A module on the new content model is one read of a chapter of collapsible
	// sections, with a hero summary and no register toggle. It opts in with
	// `template: sections` in its front matter, so every module not yet migrated
	// keeps the three-register toggle. See docs/content-model.md.
	const structured = $derived(viewMeta?.template === 'sections');
	const model = $derived(structured ? splitSections(viewSegments) : null);
	// On the new model there is one read, so its quizzes always draw; on the old
	// model they only draw in the full read.
	const feedQuizzes = $derived(structured ? viewQuizzes : activeQuizzes);
</script>

<svelte:head>
	<title>{mod.title} · metal to market</title>
	<meta name="description" content={mod.summary} />
</svelte:head>

<article class="module" style={`--track: ${hue}`}>
	<a class="crumb" href="/">← Curriculum</a>

	<header class="head">
		<p class="eyebrow">Track {mod.track.index} · {mod.track.title}</p>
		<div class="title-row">
			<span class="wave">
				<SignalStrip value={Number(mod.id)} bits={8} cell={12} height={24} color="var(--track)" />
			</span>
			<h1>{mod.title}</h1>
		</div>
		<p class="lede">{mod.summary}</p>

		<div class="badges">
			<span class="badge is-track"><span class="dot"></span>{mod.track.title}</span>
			<span
				class="badge"
				class:is-built={mod.status === 'built'}
				class:is-planned={mod.status !== 'built'}
			>
				<span class="dot"></span>{mod.status === 'built' ? 'Built' : 'Planned'}
			</span>
			{#if viewMeta?.last_reviewed}
				<span class="badge">Reviewed <span class="tabular">{viewMeta.last_reviewed}</span></span>
			{/if}
			{#each mod.languages as l (l)}
				<span class="pill">{langLabel[l] ?? l}</span>
			{/each}
		</div>

		{#if !structured}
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
				Three complete reads: the full deep dive, a self-contained summary, or a from-zero
				walkthrough.
			</p>
		{/if}

		{#if prerequisites.length}
			<nav class="requires" aria-label="Read first">
				<span class="eyebrow">Read first</span>
				<ul>
					{#each prerequisites as p (p.id)}
						<li>
							<a href={`/${p.track.slug}/${p.slug}`}>
								<span class="req-id tabular">{p.id}</span>
								<span>{p.title.split(':')[0]}</span>
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}
	</header>

	{#snippet segmentView(seg: Segment, quizzes: readonly Quiz[])}
		{#if seg.kind === 'html'}
			<div class="prose"><GatedProse html={seg.html} {quizzes} /></div>
		{:else}
			{@const Fig = FIGURES[seg.slug]}
			{#if Fig}
				<div class="figure-bleed"><Fig /></div>
			{:else}
				<div class="prose">
					<p><em>Missing figure: {seg.slug}</em></p>
				</div>
			{/if}
		{/if}
	{/snippet}

	{#if activeSegments.length}
		<div class="module-grid">
			{#if viewHeadings.length > 1}
				<nav class="outline" aria-label="On this page">
					<p class="eyebrow">On this page</p>
					<ul>
						{#each viewHeadings as h (h.id)}
							<li class:sub={h.depth === 3}>
								<a href={`#${h.id}`}>{h.text}</a>
							</li>
						{/each}
					</ul>
				</nav>
			{/if}
			{#if structured && model}
				{#if model.hero.length}
					<section class="model-hero" aria-label="In short">
						{#each model.hero as seg, i (i)}{@render segmentView(seg, feedQuizzes)}{/each}
					</section>
				{/if}
				{#each model.sections as sec (sec.id)}
					<details class="chapter" open id={sec.id}>
						<summary class="chapter-head">
							<h2 class="chapter-title">{@html sec.titleHtml}</h2>
							<span class="chev" aria-hidden="true"></span>
						</summary>
						<div class="chapter-body">
							{#each sec.segments as seg, i (i)}{@render segmentView(seg, feedQuizzes)}{/each}
							{#each sec.children as sub (sub.id)}
								<section class="subchapter" id={sub.id}>
									<h3 class="subchapter-title">{@html sub.titleHtml}</h3>
									{#each sub.segments as seg, i (i)}{@render segmentView(seg, feedQuizzes)}{/each}
								</section>
							{/each}
						</div>
					</details>
				{/each}
			{:else}
				{#each activeSegments as seg, i (i)}{@render segmentView(seg, activeQuizzes)}{/each}
			{/if}

			<aside class="rail" aria-label="Module details">
				<div class="rail-block spec">
					<p class="eyebrow">At a glance</p>
					<dl>
						<div>
							<dt>Track</dt>
							<dd>{mod.track.title}</dd>
						</div>
						<div>
							<dt>Module</dt>
							<dd class="tabular">{mod.id}</dd>
						</div>
						<div>
							<dt>Status</dt>
							<dd>{mod.status === 'built' ? 'Built' : 'Planned'}</dd>
						</div>
						{#if viewMeta?.last_reviewed}
							<div>
								<dt>Reviewed</dt>
								<dd class="tabular">{viewMeta.last_reviewed}</dd>
							</div>
						{/if}
						{#if mod.languages.length}
							<div>
								<dt>Labs</dt>
								<dd>{mod.languages.map((l) => langLabel[l] ?? l).join(', ')}</dd>
							</div>
						{/if}
					</dl>
				</div>

				<div class="rail-block lens">
					<p class="eyebrow">
						Where this bites
						<InfoButton
							label="What this section is"
							text="How this topic shows up in trading and low latency. The spine is architecture and systems; this is the lens at the end, not the point."
						/>
					</p>
					<p>{mod.quantLens}</p>
				</div>
			</aside>
		</div>
	{:else if gated}
		{#if failed}
			<div class="empty card">
				<p class="eyebrow">Unavailable</p>
				<p>
					This page could not be loaded. Reload to try again, and sign in again if it keeps failing.
				</p>
			</div>
		{:else}
			<div class="empty" aria-hidden="true"></div>
		{/if}
	{:else}
		<div class="empty card">
			<p class="eyebrow">Planned</p>
			<p>
				This module is on the spine but not written yet. The deep dive, the lab, and the charts land
				here next. Start at
				<a href="/on-ramp/what-a-computer-does">00, what a computer does</a>.
			</p>
		</div>
	{/if}

	{#if mod.why?.length}
		<section class="why" aria-label="Why it is built this way">
			<h2>Why it is built this way</h2>
			<ul>
				{#each mod.why as line, i (i)}
					<li>{line}</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if viewMeta?.references?.length}
		<section class="refs">
			<p class="eyebrow">References</p>
			<ol>
				{#each viewMeta.references as ref, i (i)}
					<li>{ref}</li>
				{/each}
			</ol>
		</section>
	{/if}

	{#if mod.languages.length}
		<p class="viz-note">
			The lab for this module lives in <code>labs/{labDir}/</code>.
		</p>
	{/if}

	<nav class="pager" aria-label="Module">
		{#if nav.prev}
			<a class="prev" href={`/${nav.prev.track.slug}/${nav.prev.slug}`}>
				<span class="eyebrow">← {nav.prev.id}</span>
				<span>{nav.prev.title.split(':')[0]}</span>
			</a>
		{:else}
			<span></span>
		{/if}
		{#if nav.next}
			<a class="next" href={`/${nav.next.track.slug}/${nav.next.slug}`}>
				<span class="eyebrow">{nav.next.id} →</span>
				<span>{nav.next.title.split(':')[0]}</span>
			</a>
		{/if}
	</nav>
</article>

<style>
	.module {
		max-width: none;
		margin-inline: auto;
	}
	.crumb {
		font-size: 0.82rem;
		color: var(--steel);
	}
	.crumb:hover {
		color: var(--signal);
	}
	.head {
		margin: 1.4rem 0 1.8rem;
		border-bottom: 2px solid var(--track);
		padding-bottom: 1.3rem;
	}
	.title-row {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin: 0.5rem 0 0.8rem;
		flex-wrap: wrap;
	}
	.wave {
		flex: none;
	}
	.head h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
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
		align-items: center;
		gap: 0.4rem;
		margin-top: 1.1rem;
		flex-wrap: wrap;
	}

	/* The floor this module stands on, named and linked, so a reader with gaps
	   has somewhere to go before the prose. */
	.requires {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0.4rem 0.9rem;
		margin-top: 1rem;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--copper);
		border-radius: var(--radius);
		background: var(--die);
		padding: 0.5rem 0.85rem;
	}
	.requires .eyebrow {
		color: var(--copper);
	}
	.requires ul {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1rem;
		margin: 0;
		padding: 0;
	}
	.requires a {
		display: inline-flex;
		align-items: baseline;
		gap: 0.4rem;
		font-size: 0.9rem;
		color: var(--ink);
	}
	.requires a:hover {
		color: var(--signal);
	}
	.req-id {
		font-size: 0.78rem;
		color: var(--steel);
	}

	/* The datasheet spec rail: the module's facts as a small definition list. */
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
	.spec dl {
		margin: 0;
		display: grid;
		gap: 0.45rem;
	}
	.spec dl > div {
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		font-size: 0.85rem;
	}
	.spec dt {
		color: var(--steel);
	}
	.spec dd {
		margin: 0;
		text-align: right;
		color: var(--ink);
	}
	.lens {
		border-left: 3px solid var(--track);
		background: var(--wash);
	}
	.lens .eyebrow {
		color: color-mix(in oklab, var(--track) 60%, var(--ink));
	}
	.lens p:last-child {
		margin: 0;
		font-size: 0.9rem;
		line-height: 1.6;
	}

	.outline ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.85rem;
	}
	.outline li.sub {
		padding-left: 0.9rem;
	}
	.outline a {
		display: block;
		color: var(--steel);
		line-height: 1.35;
	}
	.outline a:hover {
		color: var(--signal);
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
		transition:
			color var(--dur-1) ease,
			background var(--dur-1) ease;
	}
	.register button:hover {
		color: var(--ink);
	}
	.register button.active {
		background: var(--ink);
		color: var(--substrate);
	}
	/* A one-line note that names the three registers as three whole reads, so the
	   toggle does not read as a length filter. */
	.register-note {
		margin: 0.5rem 0 0;
		font-size: 0.82rem;
		color: var(--steel);
		max-width: 40rem;
	}

	.empty {
		padding: 1.2rem 1.3rem;
	}
	.empty a {
		color: var(--signal);
		text-decoration: underline;
	}
	/* The reason behind the topic, in the same card style as a design anchor,
	   with the track accent the rest of the page uses. */
	.why {
		max-width: var(--measure);
		margin: 2.4rem auto 0;
		border: 1px solid var(--hairline);
		border-left: 3px solid var(--track);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem;
	}
	.why h2 {
		font-size: 1rem;
		margin: 0 0 0.5rem;
	}
	.why ul {
		margin: 0;
		padding-left: 1.1rem;
		font-size: 0.9rem;
		line-height: 1.6;
	}
	.why li + li {
		margin-top: 0.35rem;
	}
	.refs {
		margin-top: 2.5rem;
		padding-top: 1.3rem;
		border-top: 1px solid var(--hairline);
	}
	.refs ol {
		margin: 0.6rem 0 0;
		padding-left: 1.2rem;
		color: var(--steel);
		font-size: 0.9rem;
		max-width: var(--measure);
	}
	.refs li + li {
		margin-top: 0.3rem;
	}
	.viz-note {
		margin-top: 2rem;
		font-size: 0.84rem;
		color: var(--steel);
	}
	.viz-note code {
		font-family: var(--font-data);
		background: var(--sunken);
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0.05em 0.35em;
	}
	.pager {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 2.5rem;
		padding-top: 1.4rem;
		border-top: 1px solid var(--hairline);
	}
	.pager a {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		max-width: 45%;
	}
	.pager .next {
		text-align: right;
		margin-left: auto;
	}
	.pager a:hover span:last-child {
		color: var(--signal);
	}

	/* The new content model: one read of collapsible sections, a hero summary on
	   top. The hero section is a plain wrapper; the :::hero aside inside it, styled
	   in app.css, is the box. Each section is a <details> so a reader can fold the
	   chapter down to its headings. */
	.model-hero {
		margin-bottom: 1.4rem;
	}
	.chapter {
		margin-top: 1rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
	}
	.chapter-head {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		cursor: pointer;
		list-style: none;
		padding: 0.8rem 1rem;
	}
	.chapter-head::-webkit-details-marker {
		display: none;
	}
	.chapter-title {
		margin: 0;
		font-size: var(--t-4);
	}
	.chev {
		flex: none;
		width: 0.55rem;
		height: 0.55rem;
		margin-left: auto;
		border-right: 2px solid var(--steel);
		border-bottom: 2px solid var(--steel);
		transform: rotate(45deg);
		transition: transform var(--dur-1) ease;
	}
	.chapter[open] .chev {
		transform: rotate(-135deg);
	}
	.chapter-body {
		padding: 0 1rem 1rem;
	}
	.subchapter {
		margin-top: 1.2rem;
	}
	.subchapter-title {
		margin: 0 0 0.4rem;
		font-size: var(--t-3);
	}
	@media (prefers-reduced-motion: reduce) {
		.chev {
			transition: none;
		}
	}
</style>
