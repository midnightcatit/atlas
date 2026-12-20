<script lang="ts">
	import WireExercise from '$lib/components/interactive/WireExercise.svelte';
	import { WIRE_RING_PATH } from '$lib/components/interactive/wireExercises';

	/**
	 * The wire-it exercise for the ring buffer's index path. Module 23 explains that
	 * the write and read pointers are counters that run past the array and are
	 * masked into slot numbers. This is the reader's turn to wire that data path.
	 */
</script>

<WireExercise
	exercise={WIRE_RING_PATH}
	lede="Two counters, two masks, one slot array."
	caption="A pointer never wraps, because it counts messages ever; the mask, the count ANDed with N minus 1, turns that count into a slot in the ring. The writer fills the slot its mask names, the reader drains the slot its own mask names, and because each pointer is written by one thread the two never contend."
/>
