<script lang="ts">
	import ConceptMap from '$lib/components/diagram/ConceptMap.svelte';
	import TrackProgressFigure from '$lib/components/figures/TrackProgressFigure.svelte';
	import { courseOverview } from '$lib/map/views';
	import { session } from '$lib/session.svelte';
	import { visibleTracks } from '$lib/visible';

	const view = $derived(courseOverview(session.allowed));
	const navTracks = $derived(visibleTracks(session.allowed));
</script>

<svelte:head>
	<title>Concept map · metal to market</title>
	<meta
		name="description"
		content="The whole spine as a concept map: every track and module, with typed nodes, labeled edges, and a layout you can reflow."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">The spine, one picture</p>
	<h1>Concept map</h1>
	<p class="lede">
		The whole curriculum, generated from the data and drawn as a concept map. Hover a node to see
		its edges, click one for the detail, and use the direction button to reflow the layout. Each
		edge means something: a track contains its modules.
	</p>
</header>

<TrackProgressFigure tracks={navTracks} />

<ConceptMap {view} />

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
		max-width: 42rem;
	}
</style>
