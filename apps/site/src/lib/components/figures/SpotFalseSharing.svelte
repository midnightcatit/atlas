<script lang="ts">
	import SpotExercise from '$lib/components/interactive/SpotExercise.svelte';
	import { SPOT_FALSE_SHARING } from '$lib/components/interactive/spotExercises';

	/**
	 * The spot-it exercise for the ring buffer: find the two counters that share a
	 * cache line. The module's false-sharing section is the one idea turned into a
	 * task, the two hot counters a producer and a consumer each bump per message.
	 */
</script>

<SpotExercise
	exercise={SPOT_FALSE_SHARING}
	lede="A producer and a consumer each bump one counter per message. The struct below is fast in theory and slow in practice, and the reason is a single line of layout."
	caption="Coherence works at the cache line, not the byte, so two counters in one 64-byte line ping-pong between the cores: each write invalidates the other core's copy. Padding each counter onto its own line, 56 wasted bytes apart, removes the sharing and the stall it causes."
/>
