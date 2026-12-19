<script lang="ts">
	import OrderExercise from '$lib/components/interactive/OrderExercise.svelte';
	import { ORDER_PIPELINE } from '$lib/components/interactive/orderExercises';

	/**
	 * The order-it exercise for the instruction pipeline: put the five stages an
	 * instruction passes through in order. The module introduces the instruction
	 * and how a machine runs it, and the pipeline that overlaps the stages is the
	 * next step the module points to.
	 */
</script>

<OrderExercise
	exercise={ORDER_PIPELINE}
	lede="A machine runs one instruction through a fixed set of stages. Start with the first thing the machine does with an instruction and end with the last."
	caption="Fetch reads the instruction, decode works out what it is, execute does the work, the memory stage reads or writes, and write back stores the result. A pipeline lets all five run at once, each on a different instruction, which is why one instruction still takes five cycles but a steady stream retires one per cycle."
/>
