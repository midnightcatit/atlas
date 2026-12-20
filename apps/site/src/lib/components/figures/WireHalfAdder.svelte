<script lang="ts">
	import WireExercise from '$lib/components/interactive/WireExercise.svelte';
	import { WIRE_HALF_ADDER } from '$lib/components/interactive/wireExercises';

	/**
	 * The wire-it exercise for the half adder. Module 06 introduces the gates and
	 * the full adder; the half adder is the one-bit circuit underneath it, an XOR
	 * for the sum and an AND for the carry, and this is the reader's turn to build
	 * it by hand.
	 */
</script>

<WireExercise
	exercise={WIRE_HALF_ADDER}
	lede="Two bits in, a sum and a carry out."
	caption="The XOR fires when exactly one input is set, which is the sum bit. The AND fires only when both are set, which is the carry. Every wire is a signal: an output port drives an input port, and an input holds one wire. Add a carry-in and a second half adder and you have the full adder this module builds next."
/>
