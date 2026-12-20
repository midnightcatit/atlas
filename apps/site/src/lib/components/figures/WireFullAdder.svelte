<script lang="ts">
	import WireExercise from '$lib/components/interactive/WireExercise.svelte';
	import { WIRE_FULL_ADDER } from '$lib/components/interactive/wireExercises';

	/**
	 * The wire-it exercise for the full adder. Module 09 compares adder depths, and
	 * the full adder is the block those chains are made of. It is built from two
	 * half adders and an OR, and this is the reader's turn to wire it.
	 */
</script>

<WireExercise
	exercise={WIRE_FULL_ADDER}
	lede="Two bits and a carry in, a sum and a carry out."
	caption="The first half adder sums A and B. The second adds the carry-in to that partial sum, which is the final sum bit. Either half adder can produce a carry, so an OR combines them into the carry-out. Chain this block end to end, feeding each carry-out into the next carry-in, and you have the ripple-carry adder module 06 built."
/>
