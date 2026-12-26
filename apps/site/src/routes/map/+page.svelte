<script lang="ts">
	import ConceptMap from '$lib/components/diagram/ConceptMap.svelte';
	import TrackProgressFigure from '$lib/components/figures/TrackProgressFigure.svelte';
	import { courseOverview } from '$lib/map/views';
	import { session } from '$lib/session.svelte';
	import { visibleTracks } from '$lib/visible';

	const view = $derived(courseOverview(session));
	const navTracks = $derived(visibleTracks(session));
</script>

<svelte:head>
	<title>Concept map · metal to market</title>
	<meta
		name="description"
		content="An orientation map of the curriculum: the tracks and what each one builds on, drawn from the data, so you can see where a topic sits before you read it."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Orientation</p>
	<h1>Concept map</h1>
	<p class="lede">
		A map to get your bearings, not a track to read end to end. It is drawn from the curriculum
		data, and every arrow carries one relation: a track points at the one that builds on it. So
		the tracks with no arrow coming in are the floors, and a click opens a track's own map.
	</p>
	<p class="start">
		<a href="/on-ramp/what-a-computer-does">Start at 00: what a computer does →</a>
		<a href="/start">How the curriculum is organized →</a>
	</p>
</header>

<ConceptMap {view} />

<section class="progress" aria-label="Progress by track">
	<p class="eyebrow">How much is written</p>
	<TrackProgressFigure tracks={navTracks} />
</section>

<style>
	.head {
		max-width: 44rem;
		margin-bottom: 1.6rem;
	}
	.head h1 {
		font-size: clamp(1.5rem, 3vw, 2rem);
		margin: 0.5rem 0 0.7rem;
	}
	.lede {
		color: var(--steel);
		max-width: 42rem;
	}
	.start {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.4rem;
		margin: 0.9rem 0 0;
		font-size: 0.9rem;
	}
	.start a {
		color: var(--signal);
	}
	.progress {
		margin-top: 1.6rem;
	}
	.progress .eyebrow {
		display: block;
		margin-bottom: 0.6rem;
	}
</style>
