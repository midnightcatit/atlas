<script lang="ts">
	import { tracks, projects } from '@m2m/curriculum';
	import { trackColor } from '$lib/tokens';

	const moduleCount = tracks.reduce((n, t) => n + t.modules.length, 0);
	const built = tracks.reduce(
		(n, t) => n + t.modules.filter((m) => m.status === 'built').length,
		0,
	);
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

<section class="block">
	<h2>What you need</h2>
	<p>
		For the site, nothing but a browser. For the labs, a little tooling: Node and pnpm to run the
		site, Python 3 for the Python labs (no packages beyond the standard library), and Rust with
		<code>cargo</code> for the Rust labs. If you only have Python, every lab has a Python twin, so
		you can follow along without Rust.
	</p>
</section>

<section class="block">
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

<section class="block">
	<h2>Every module is the same four parts</h2>
	<ul class="ways">
		<li><strong>A deep dive.</strong> The mechanism, written out, not glossed.</li>
		<li><strong>A lab.</strong> Runnable code you write and understand yourself.</li>
		<li><strong>Figures.</strong> Diagrams and charts, some of them interactive.</li>
		<li>
			<strong>A lens.</strong> One short note on where the topic bites in trading and low latency.
		</li>
	</ul>
</section>

<section class="block">
	<h2>Three paths</h2>
	<div class="paths">
		<div class="path">
			<h3>Foundations first</h3>
			<p>Start at module 00 and go in order. The slow, complete way.</p>
			<a href="/foundations/bits-and-gates">Begin at 00 →</a>
		</div>
		<div class="path">
			<h3>Systems first</h3>
			<p>Skip to the operating system and networks, then read down.</p>
			<a href="/systems/operating-system">Begin at 09 →</a>
		</div>
		<div class="path">
			<h3>Builder first</h3>
			<p>Pick a project, and follow the modules it pulls in as you go.</p>
			<a href="/build">See the projects →</a>
		</div>
	</div>
</section>

<section class="block">
	<h2>The tracks</h2>
	<ul class="tracks">
		{#each tracks as t (t.id)}
			<li>
				<span class="dot" style={`background: ${trackColor(t.slug)}`}></span>
				<span class="tname">{t.title}</span>
				<span class="tcount tabular">{t.modules.filter((m) => m.status === 'built').length}/{t.modules.length}</span>
			</li>
		{/each}
	</ul>
	<p class="muted">
		{projects.length} projects so far, and the software engineering track (32 to 41) is being written
		now.
	</p>
</section>

<style>
	.head {
		max-width: 48rem;
		margin-bottom: 2.2rem;
	}
	.head h1 {
		font-size: clamp(1.9rem, 4vw, 2.6rem);
		margin: 0.5rem 0 0.8rem;
	}
	.lede {
		color: var(--steel);
		font-size: 1.06rem;
	}
	.block {
		max-width: 46rem;
		margin-bottom: 2.2rem;
	}
	.block h2 {
		font-size: 1.3rem;
		margin-bottom: 0.6rem;
	}
	.block p {
		color: var(--steel);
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
	.paths {
		display: grid;
		gap: 0.8rem;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
	}
	.path {
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem;
	}
	.path h3 {
		font-size: 1rem;
	}
	.path p {
		font-size: 0.88rem;
		margin: 0.3rem 0 0.6rem;
	}
	.path a {
		font-family: var(--font-data);
		font-size: 0.8rem;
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
