<script lang="ts">
	import SignalStrip from '$lib/components/SignalStrip.svelte';
	import { waveformPath } from '$lib/viz/waveform';
	import { trackColor } from '$lib/tokens';
	import TrackProgressFigure from '$lib/components/figures/TrackProgressFigure.svelte';
	import { session } from '$lib/session.svelte';
	import { visibleTracks } from '$lib/visible';

	// The home list, its counts and the progress chart all read the visible
	// curriculum, so nothing on the page names a private module to a reader who
	// may not open it.
	const navTracks = $derived(visibleTracks(session.allowed));
	const built = $derived(
		navTracks.reduce((n, t) => n + t.modules.filter((m) => m.status === 'built').length, 0),
	);
	const total = $derived(navTracks.reduce((n, t) => n + t.modules.length, 0));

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
		<a class="start" href="/on-ramp/what-a-computer-does">Start at 00: what a computer does →</a>
	</div>
</section>

<TrackProgressFigure tracks={navTracks} />

<section class="map" aria-label="Curriculum map">
	{#each navTracks as track (track.id)}
		{@const done = track.modules.filter((m) => m.status === 'built').length}
		<article class="track" style={`--track: ${trackColor(track.slug)}`}>
			<header class="track-head">
				<div>
					<p class="eyebrow">Track {track.index}</p>
					<h2>{track.title}</h2>
				</div>
				<span class="meter tabular">{done}/{track.modules.length}</span>
			</header>
			<p class="track-lede">{track.lede}</p>

			<ul class="mods">
				{#each track.modules as m (m.id)}
					<li>
						<a class="mod" href={`/${track.slug}/${m.slug}`} class:stub={m.status === 'stub'}>
							<span class="wave"><SignalStrip value={Number(m.id)} bits={8} cell={7} height={18} color="var(--track)" label={false} /></span>
							<span class="txt">
								<span class="mod-title">
									<span class="mod-id tabular">{m.id}</span>
									{m.title}
								</span>
								<span class="mod-sum">{m.summary}</span>
								<span class="mod-lens"><b>Quant lens.</b> {m.quantLens}</span>
							</span>
							<span class="state">{m.status === 'built' ? 'built' : 'planned'}</span>
						</a>
					</li>
				{/each}
			</ul>
		</article>
	{/each}
</section>

<style>
	.hero {
		max-width: 44rem;
		margin-bottom: 3.5rem;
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
	.start {
		margin-left: auto;
		background: var(--ink);
		color: var(--die);
		border-radius: 999px;
		padding: 0.55rem 1.1rem;
		font-size: 0.9rem;
		font-weight: 500;
	}
	@media (max-width: 640px) {
		.start {
			margin-left: 0;
		}
	}

	.map {
		display: flex;
		flex-direction: column;
		gap: 2.5rem;
	}
	.track {
		border-top: 2px solid var(--track);
		padding-top: 1.1rem;
	}
	.track-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}
	.track-head h2 {
		font-size: var(--t-4);
		margin-top: 0.15rem;
	}
	.meter {
		font-size: 0.8rem;
		color: var(--steel);
		border: 1px solid var(--hairline);
		border-radius: 999px;
		padding: 0.15rem 0.6rem;
	}
	.track-lede {
		color: var(--steel);
		max-width: 60ch;
		margin: 0.7rem 0 1.2rem;
	}
	.mods {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	@media (min-width: 1200px) {
		.mods {
			grid-template-columns: repeat(auto-fill, minmax(24rem, 1fr));
		}
	}
	.mod {
		display: grid;
		grid-template-columns: 3.2rem 1fr auto;
		gap: 0.9rem;
		align-items: start;
		padding: 0.75rem 0.85rem;
		border: 1px solid var(--hairline);
		border-radius: var(--radius);
		background: var(--die);
	}
	.mod:hover {
		border-color: var(--track);
	}
	.mod.stub {
		background: color-mix(in oklab, var(--die) 60%, var(--substrate));
	}
	.wave {
		padding-top: 0.35rem;
	}
	.txt {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		min-width: 0;
	}
	.mod-title {
		font-family: var(--font-display);
		font-size: 0.98rem;
		font-weight: 500;
	}
	.mod-id {
		color: var(--copper);
		margin-right: 0.5rem;
		font-size: 0.85rem;
	}
	.mod-sum {
		font-size: 0.88rem;
		color: var(--steel);
	}
	.mod-lens {
		font-size: 0.82rem;
		color: var(--steel);
		margin-top: 0.2rem;
	}
	.mod-lens b {
		color: var(--track);
		font-weight: 600;
	}
	.state {
		font-family: var(--font-data);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--steel);
		border: 1px solid var(--hairline);
		border-radius: 999px;
		padding: 0.1rem 0.5rem;
		align-self: start;
	}
	@media (max-width: 640px) {
		.mod {
			grid-template-columns: 2.4rem 1fr;
		}
		.state {
			display: none;
		}
	}
</style>
