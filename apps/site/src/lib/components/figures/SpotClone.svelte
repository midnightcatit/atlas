<script lang="ts">
	import SpotExercise from '$lib/components/interactive/SpotExercise.svelte';
	import { SPOT_CLONE } from '$lib/components/interactive/spotExercises';

	/**
	 * The spot-it exercise for systems programming: find the clone where a move
	 * would do. The module's ownership rule, each value has one owner and a moved
	 * value is not copied, is the idea; this is a buffer duplicated on every frame
	 * for no reason.
	 */
</script>

<SpotExercise
	exercise={SPOT_CLONE}
	lede="This runs on every frame of a hot path. One line duplicates the whole buffer, and the rest of the function only ever borrows it."
	caption="Ownership and borrows cost nothing at run time, so the fix is free: move the buffer instead of cloning it, or borrow it directly. On a hot path, removing that allocation and copy is worth more than most algorithmic changes, which is why the module says reducing allocations often beats a cleverer algorithm."
/>
