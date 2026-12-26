<script lang="ts">
	import { projects } from '@m2m/curriculum';
	import { trackColor } from '$lib/tokens';
	import { session } from '$lib/session.svelte';
	import { visibleTracks } from '$lib/visible';

	// The track list and its counts read the visible curriculum, so a private
	// module is never counted or named to a reader who may not open it.
	const navTracks = $derived(visibleTracks(session));
	const moduleCount = $derived(navTracks.reduce((n, t) => n + t.modules.length, 0));
	const built = $derived(
		navTracks.reduce((n, t) => n + t.modules.filter((m) => m.status === 'built').length, 0),
	);

	const sections = [
		{ id: 'need', label: 'What you need' },
		{ id: 'organized', label: 'How it is organized' },
		{ id: 'parts', label: 'Every module is the same four parts' },
		{ id: 'tracks', label: 'The tracks' },
	];

	const paths = [
		{ title: 'Foundations first', body: 'Start at module 00, what a computer does, and go in order. The slow, complete way.', href: '/on-ramp/what-a-computer-does', link: 'Begin at 00 →' },
		{ title: 'Systems first', body: 'Skip to the operating system and networks, then read down.', href: '/systems/operating-system', link: 'Begin at 15 →' },
		{ title: 'Builder first', body: 'Pick a project, and follow the modules it pulls in as you go.', href: '/build', link: 'See the projects →' },
	];
</script>

<svelte:head>
	<title>Start here · metal to market</title>
	<meta
		name="description"
		content="How to use this curriculum: how it is organized, what you need, and three paths through it, from the first gate to building whole systems."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Orientation</p>
	<h1>Start here</h1>
	<p class="lede">
		This is a study of how a computer works, from a single gate up to a distributed system, aimed
		at someone who wants to understand the whole stack well enough to build almost anything on it.
		It is {moduleCount} modules so far, {built} written out, and it is meant to be read in order,
		but you do not have to.
	</p>
</header>

<div class="module-grid">
	<nav class="outline" aria-label="On this page">
		<p class="eyebrow">On this page</p>
		<ul>
			{#each sections as s (s.id)}
				<li><a href={`#${s.id}`}>{s.label}</a></li>
			{/each}
		</ul>
	</nav>

	<div class="prose">
		<section id="need">
			<h2>What you need</h2>
			<p>
				For the site, nothing but a browser. For the labs, a little tooling: Node and pnpm to run
				the site, Python 3 for the Python labs (no packages beyond the standard library), and Rust
				with <code>cargo</code> for the Rust labs. If you only have Python, every lab has a Python
				twin, so you can follow along without Rust.
			</p>
		</section>

		<section id="organized">
			<h2>How it is organized</h2>
			<p>There are four ways to move through the material, and they fit together:</p>
			<ul class="ways">
				<li>
					<strong>The spine.</strong> The modules, in dependency order, from the ground up. This is
					where the depth is.
				</li>
				<li>
					<strong>Journeys.</strong> A request followed from electricity to screen through a real
					system, with drill-downs into each component. This is where the breadth is.
				</li>
				<li>
					<strong>Build it.</strong> Guided projects that tie several modules into a running thing.
					This is where it becomes the ability to build.
				</li>
				<li>
					<strong>The map.</strong> The whole spine as one diagram, generated from the data, so you
					can see what exists and where you are.
				</li>
			</ul>
		</section>

		<section id="parts">
			<h2>Every module is the same four parts</h2>
			<ul class="ways">
				<li><strong>A deep dive.</strong> The mechanism, written out, not glossed.</li>
				<li><strong>A lab.</strong> Runnable code you write and understand yourself.</li>
				<li><strong>Figures.</strong> Diagrams and charts, some of them interactive.</li>
				<li>
					<strong>A lens.</strong> One short note on where the topic bites in trading and low
					latency.
				</li>
			</ul>
		</section>

		<section id="tracks">
			<h2>The tracks</h2>
			<ul class="tracks">
				{#each navTracks as t (t.id)}
					<li>
						<span class="dot" style={`background: ${trackColor(t.slug)}`}></span>
						<span class="tname">{t.title}</span>
						<span class="tcount tabular"
							>{t.modules.filter((m) => m.status === 'built').length}/{t.modules.length}</span
						>
					</li>
				{/each}
			</ul>
			<p class="muted">
				The full index, with every track's modules and counts, is on the
				<a href="/#tracks">home page</a>. {projects.length} projects so far.
			</p>
		</section>
	</div>

	<aside class="rail">
		<div class="rail-block">
			<p class="eyebrow">Three paths</p>
			<div class="paths">
				{#each paths as p (p.href)}
					<div class="path">
						<h3>{p.title}</h3>
						<p>{p.body}</p>
						<a href={p.href}>{p.link}</a>
					</div>
				{/each}
			</div>
		</div>
	</aside>
</div>

<style>
	.head {
		margin-bottom: 2.2rem;
	}
	.head h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.5rem 0 0.8rem;
	}
	.lede {
		color: var(--ink);
		font-size: var(--t-3);
		line-height: 1.5;
		max-width: 44rem;
	}

	section h2 {
		margin-top: 0;
	}
	.ways {
		margin: 0;
		padding-left: 1.1rem;
		color: var(--steel);
	}
	.ways li {
		margin-top: 0.4rem;
	}
	.ways strong {
		color: var(--ink);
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
	.paths {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
	}
	.path {
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--sunken);
		padding: 0.8rem 0.9rem;
	}
	.path h3 {
		font-size: 0.95rem;
		margin: 0;
	}
	.path p {
		font-size: 0.84rem;
		margin: 0.3rem 0 0.5rem;
		color: var(--steel);
	}
	.path a {
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--signal);
	}
	.tracks {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.tracks li {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.95rem;
	}
	.dot {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 3px;
	}
	.tname {
		flex: 1;
	}
	.tcount {
		color: var(--steel);
		font-size: 0.8rem;
	}
	.muted {
		color: var(--steel);
		font-size: 0.88rem;
		margin-top: 0.8rem;
	}
	code {
		font-family: var(--font-data);
		font-size: 0.86em;
		background: var(--sunken);
		border: 1px solid var(--hairline);
		border-radius: 4px;
		padding: 0.05em 0.35em;
	}
</style>
