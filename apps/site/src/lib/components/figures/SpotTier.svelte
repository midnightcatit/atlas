<script lang="ts">
	import SpotExercise from '$lib/components/interactive/SpotExercise.svelte';
	import { SPOT_TIER } from '$lib/components/interactive/spotExercises';

	/**
	 * The spot-it exercise for cloud storage: find the lifecycle rule that does not
	 * match the access pattern. The module's rule of thumb, put an object in the
	 * cheapest tier whose access pattern it actually has, is the idea, and a clip
	 * read fifty times a day is not archive data.
	 */
</script>

<SpotExercise
	exercise={SPOT_TIER}
	lede="Storing bytes and serving bytes are two promises, and the tier is where they meet. One line here moves the objects to a tier built for data read rarely. The read pattern says they are not that."
	caption="Archive cuts the storage price and adds hours of retrieval delay and a minimum duration that bills as if the object never left. A hot object belongs in a hot tier, which is why the rule of thumb is to match the tier to the access pattern the data actually has, not to the cheapest price on the list."
/>
