<script lang="ts">
	import { tracks } from '@m2m/curriculum';
	import { buildMindmap } from '$lib/viz/mindmap';
	import { trackColor } from '$lib/tokens';
	import TrackProgressFigure from '$lib/components/figures/TrackProgressFigure.svelte';

	/**
	 * The spine as one picture. The layout is computed from the curriculum data, so
	 * the map cannot drift from what exists. Track is the inner ring, modules the
	 * outer ring, root at the centre.
	 */
	const map = buildMindmap(tracks);
	const R = map.extent;
	const short = (s: string) => s.split(':')[0];
	const idOf = (id: string) => id.slice(id.indexOf(':') + 1);
</script>

<svelte:head>
	<title>Concept map · metal to market</title>
</svelte:head>

<header class="head">
	<p class="eyebrow">The spine, one picture</p>
	<h1>Concept map</h1>
	<p class="lede">
		Every track and module, generated from the curriculum data. Track sits on the inner ring,
		modules on the outer, 		ordered low to high around the circle. Click a node to open it.
	</p>
</header>

<TrackProgressFigure />

<div class="stage">
	<svg viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} role="img" aria-label="Radial map of the curriculum">
		{#each map.links as l (l.from + l.to)}
			<path
				d={l.d}
				fill="none"
				stroke={trackColor(l.track)}
				stroke-opacity="0.3"
				stroke-width="1.1"
			/>
		{/each}

		<circle cx="0" cy="0" r="6" fill="var(--ink)" />

		{#each map.nodes as n (n.id)}
			{#if n.kind === 'track'}
				<g class="node">
					<circle cx={n.x} cy={n.y} r="7" fill={trackColor(n.track)} />
					<text
						x={n.x}
						y={n.y - 13}
						text-anchor="middle"
						class="track-label"
						style={`fill: ${trackColor(n.track)}`}
					>
						{n.name}
					</text>
				</g>
			{:else if n.kind === 'module'}
				<a href={n.route}>
					<g class="node mod">
						<circle cx={n.x} cy={n.y} r="3.6" fill={trackColor(n.track)} />
						<text
							x={n.x + (n.x < -1 ? -9 : n.x > 1 ? 9 : 0)}
							y={n.y + (n.y < -1 ? -7 : 13)}
							text-anchor={n.x < -1 ? 'end' : n.x > 1 ? 'start' : 'middle'}
							class="mod-label"
						>
							<tspan class="mid">{idOf(n.id)}</tspan>
							{short(n.name)}
						</text>
					</g>
				</a>
			{/if}
		{/each}
	</svg>
</div>

<ul class="legend">
	{#each tracks as track (track.id)}
		<li>
			<span class="swatch" style={`background: ${trackColor(track.slug)}`}></span>
			{track.title}
			<span class="count tabular">{track.modules.length}</span>
		</li>
	{/each}
</ul>

<style>
	.head {
		max-width: 44rem;
		margin-bottom: 1.6rem;
	}
	.head h1 {
		font-size: clamp(1.7rem, 3.6vw, 2.4rem);
		margin: 0.5rem 0 0.7rem;
	}
	.lede {
		color: var(--steel);
		max-width: 40rem;
	}
	.stage {
		display: flex;
		justify-content: center;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: clamp(0.5rem, 2vw, 1.5rem);
		overflow: hidden;
	}
	.stage svg {
		width: 100%;
		height: auto;
		max-width: 60rem;
	}
	.node.mod circle {
		transition: r 0.12s ease;
	}
	.node.mod:hover circle {
		r: 5.4;
	}
	.track-label {
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
	}
	.mod-label {
		font-family: var(--font-body);
		font-size: 9.5px;
		fill: var(--steel);
	}
	.mod-label .mid {
		font-family: var(--font-data);
		fill: var(--copper);
	}
	.node.mod:hover .mod-label {
		fill: var(--ink);
	}
	.legend {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.4rem;
		margin: 1.4rem 0 0;
		padding: 0;
		font-size: 0.85rem;
		color: var(--steel);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.swatch {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 3px;
	}
	.count {
		color: var(--hairline-strong);
		font-size: 0.75rem;
	}
</style>
