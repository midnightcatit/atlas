<script lang="ts">
	import { waveformPath } from '$lib/viz/waveform';
	import { trackColor } from '$lib/tokens';
	import TrackProgressFigure from '$lib/components/figures/TrackProgressFigure.svelte';
	import { session } from '$lib/session.svelte';
	import { visibleTracks } from '$lib/visible';

	// The track list, its counts and the progress chart all read the visible
	// curriculum, so nothing on the page names a private module to a reader who
	// may not open it.
	const navTracks = $derived(visibleTracks(session));
	const built = $derived(
		navTracks.reduce((n, t) => n + t.modules.filter((m) => m.status === 'built').length, 0),
	);
	const total = $derived(navTracks.reduce((n, t) => n + t.modules.length, 0));

	/** The short label a module carries in a list: the part before its colon. */
	const short = (title: string) => title.split(':')[0] ?? title;

	// The doors into the site, one per way of using it. The rail lists the same
	// destinations, but it is hidden behind a button on a phone, so the front
	// door names them where a reader lands.
	const ways = [
		{
			label: 'Start at the on-ramp',
			body: 'Six short modules in plain words, no code, for a reader who has never written a program. Each one ends where the idea gets real.',
			href: '/on-ramp/what-a-computer-does',
			go: 'Begin at 00',
		},
		{
			label: 'Concept map',
			body: 'The whole spine as one diagram, built from the curriculum, so you can see what exists and where you are.',
			href: '/map',
			go: 'Open the map',
		},
		{
			label: 'Journeys',
			body: 'One request followed from the electricity to the screen, through the managed services a real system runs on.',
			href: '/journeys',
			go: 'Follow a request',
		},
		{
			label: 'System design',
			body: 'Design problems worked the way a senior engineer would, requirements first, each part linked to the module that explains it.',
			href: '/design',
			go: 'Work a design',
		},
		{
			label: 'Build it',
			body: 'Guided projects that tie several modules into a running thing you understand from the wire up.',
			href: '/build',
			go: 'See the projects',
		},
		{
			label: 'Atlas',
			body: 'Every concept on the site, one line each, with a search box over all of it.',
			href: '/atlas',
			go: 'Look something up',
		},
	];

	/** A clock and a data bus for the hero, the two traces a scope would show. */
	const clk = Array.from({ length: 46 }, (_, i) => (i % 2 === 0 ? 1 : 0));
	const data = [
		1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0,
		0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0,
	];
	const cell = 16;
	const clkPath = waveformPath(clk, { cell, high: 2, low: 17, edge: 3 });
	const dataPath = waveformPath(data, { cell, high: 2, low: 17, edge: 3 });
</script>

<svelte:head>
	<title>metal to market</title>
	<meta
		name="description"
		content="A study of how a computer works, from a single gate up to a distributed system. Start at the on-ramp, see the concept map, follow a journey, work a system design, or search the atlas."
	/>
</svelte:head>

<section class="hero">
	<p class="eyebrow">Computer architecture and systems, from the gate up</p>
	<h1>How a computer actually works, one brick at a time.</h1>
	<p class="lede">
		A study that starts at a transistor switching on and builds up to a trading system that has to
		answer in nanoseconds. Depth first, then breadth. The machine is the point; the market is the
		lens at the end.
	</p>

	<svg viewBox="0 0 760 60" class="hero-trace" aria-hidden="true">
		<g transform="translate(0, 8)">
			<path d={clkPath} fill="none" stroke="var(--signal)" stroke-width="1.6" stroke-linejoin="round" />
		</g>
		<g transform="translate(0, 30)">
			<path d={dataPath} fill="none" stroke="var(--copper)" stroke-width="1.6" stroke-linejoin="round" />
		</g>
	</svg>

	<div class="stats">
		<div class="stat">
			<span class="stat-n tabular">{total}</span>
			<span class="eyebrow">modules</span>
		</div>
		<div class="stat">
			<span class="stat-n tabular">{navTracks.length}</span>
			<span class="eyebrow">tracks</span>
		</div>
		<div class="stat">
			<span class="stat-n tabular">{built}</span>
			<span class="eyebrow">built</span>
		</div>
		<div class="cta">
			<a class="start" href="/on-ramp/what-a-computer-does">Start at 00 →</a>
			<a class="guide" href="/start">New here? Read the guide →</a>
		</div>
	</div>
</section>

<section class="ways" aria-labelledby="ways-h">
	<div class="sec-head">
		<p class="eyebrow">Ways in</p>
		<h2 id="ways-h">Where to start</h2>
		<p class="sec-lede">
			Pick the shape of what you want: read the floor, see the whole map, follow a request, work a
			design, build something, or look something up.
		</p>
	</div>

	<div class="way-grid">
		{#each ways as w (w.href)}
			<a class="way card" href={w.href}>
				<h3>{w.label}</h3>
				<p>{w.body}</p>
				<span class="go">{w.go} →</span>
			</a>
		{/each}
	</div>
</section>

<section class="spine" id="tracks" aria-labelledby="spine-h">
	<div class="sec-head">
		<p class="eyebrow">The spine</p>
		<h2 id="spine-h">Track by track</h2>
		<p class="sec-lede">
			Modules in dependency order, from a bit to a distributed system. Open a track in order, or
			jump to any module from the rail.
		</p>
	</div>

	<TrackProgressFigure tracks={navTracks} />

	<div class="track-grid">
		{#each navTracks as track (track.id)}
			{@const done = track.modules.filter((m) => m.status === 'built').length}
			{@const first = track.modules[0]}
			<article class="track card" style={`--track: ${trackColor(track.slug)}`}>
				<header class="track-head">
					<p class="eyebrow">Track {track.index}</p>
					<span class="meter tabular">{done}/{track.modules.length}</span>
				</header>
				<h3 class="track-title">
					{#if first}
						<a href={`/${track.slug}/${first.slug}`}>{track.title}</a>
					{:else}
						{track.title}
					{/if}
				</h3>
				<p class="track-lede">{track.lede}</p>
				<ul class="peek">
					{#each track.modules.slice(0, 3) as m (m.id)}
						<li>
							<a class="peek-link" href={`/${track.slug}/${m.slug}`}>
								<span class="mod-id tabular">{m.id}</span>
								{short(m.title)}
							</a>
						</li>
					{/each}
				</ul>
			</article>
		{/each}
	</div>
</section>

<style>
	.hero {
		max-width: 44rem;
		margin-bottom: 3.2rem;
	}
	.hero h1 {
		font-size: var(--t-6);
		letter-spacing: -0.02em;
		margin: 0.7rem 0 0.9rem;
	}
	.lede {
		font-size: var(--t-3);
		color: var(--steel);
		max-width: 40rem;
	}
	.hero-trace {
		width: 100%;
		height: auto;
		margin: 1.6rem 0 1.4rem;
		opacity: 0.9;
	}
	.stats {
		display: flex;
		align-items: center;
		gap: 1.6rem;
		flex-wrap: wrap;
	}
	.stat {
		display: flex;
		flex-direction: column;
	}
	.stat-n {
		font-size: 1.6rem;
		line-height: 1;
	}
	.cta {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 1.1rem;
		flex-wrap: wrap;
	}
	.start {
		background: var(--ink);
		color: var(--die);
		border-radius: 999px;
		padding: 0.55rem 1.1rem;
		font-size: 0.9rem;
		font-weight: 500;
	}
	.guide {
		font-size: 0.88rem;
		color: var(--signal);
	}

	.sec-head {
		max-width: 44rem;
		margin-bottom: 1.4rem;
	}
	.sec-head h2 {
		font-size: var(--t-4);
		margin: 0.3rem 0 0.5rem;
	}
	.sec-lede {
		color: var(--steel);
		max-width: 42rem;
	}

	.ways {
		margin-bottom: 3.2rem;
	}
	.way-grid {
		display: grid;
		gap: 0.9rem;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
	}
	.way {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		padding: 1rem 1.1rem 0.95rem;
		color: inherit;
		text-decoration: none;
	}
	.way:hover {
		border-color: var(--hairline-strong);
		background: color-mix(in oklab, var(--die) 88%, var(--signal));
	}
	.way h3 {
		font-size: 1.02rem;
		margin: 0;
	}
	.way p {
		font-size: 0.86rem;
		line-height: 1.45;
		color: var(--steel);
		margin: 0;
		flex: 1;
	}
	.way .go {
		font-family: var(--font-data);
		font-size: 0.78rem;
		color: var(--signal);
	}

	.spine {
		display: flex;
		flex-direction: column;
		gap: 1.6rem;
	}
	.spine .sec-head {
		margin-bottom: 0;
	}

	.track-grid {
		display: grid;
		gap: 1rem;
		grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
	}
	.track {
		border-top: 2px solid var(--track);
		padding: 1rem 1.1rem 1.05rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.track-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.track-title {
		font-size: var(--t-3);
		margin: 0;
	}
	.track-title a {
		color: inherit;
		text-decoration: none;
	}
	.track-title a:hover {
		color: var(--track);
	}
	.meter {
		font-size: 0.78rem;
		color: var(--steel);
		border: 1px solid var(--hairline);
		border-radius: 999px;
		padding: 0.12rem 0.6rem;
	}
	.track-lede {
		color: var(--steel);
		font-size: 0.88rem;
		line-height: 1.45;
		margin: 0;
	}
	.peek {
		list-style: none;
		margin: 0.2rem 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.peek-link {
		display: inline-flex;
		align-items: baseline;
		gap: 0.4rem;
		border: 1px solid var(--hairline);
		border-radius: 999px;
		padding: 0.14rem 0.6rem;
		font-size: 0.82rem;
		color: var(--steel);
		text-decoration: none;
	}
	.peek-link:hover {
		color: var(--ink);
		border-color: var(--track);
	}
	.mod-id {
		font-size: 0.72rem;
		color: var(--copper);
	}

	@media (max-width: 640px) {
		.cta {
			margin-left: 0;
		}
	}
</style>
