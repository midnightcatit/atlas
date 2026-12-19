<script lang="ts">
	import OrderExercise from '$lib/components/interactive/OrderExercise.svelte';
	import { ORDER_MEMORY } from '$lib/components/interactive/orderExercises';

	/**
	 * The order-it exercise for the memory hierarchy: put the levels in order from
	 * the smallest and fastest beside the core to the largest and slowest. It is
	 * the same ladder the module's pyramid figure draws, turned into a task.
	 */
</script>

<OrderExercise
	exercise={ORDER_MEMORY}
	lede="The levels nest: a tiny fast one beside the core, larger and slower ones behind it. Put them in order from the smallest and fastest to the largest and slowest."
	caption="Each level is roughly an order of magnitude slower than the one above it, and a load stops at the first level that holds what it needs. The shape matters more than the numbers: the working set decides which level a program runs at, and a loop slower than its arithmetic suggests has usually fallen onto a slow one."
/>
