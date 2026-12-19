<script lang="ts">
	import OrderExercise from '$lib/components/interactive/OrderExercise.svelte';
	import { ORDER_PJRT } from '$lib/components/interactive/orderExercises';

	/**
	 * The order-it exercise for the PJRT stack: put the layers in order from the
	 * model graph the framework builds down to the device that runs it. The module
	 * is admin-only, so this exercise is behind the gate with the rest of it: it is
	 * placed in the private markdown the Worker serves, not in the client content.
	 */
</script>

<OrderExercise
	exercise={ORDER_PJRT}
	lede="The stack runs from the framework at the top to the chip at the bottom. Put the layers in order from the model graph down to the device."
	caption="The framework builds a model graph and compiles it into a program. It hands that program to the PjRtClient, the one handle it holds, which crosses the PJRT C API to a device plugin, and the plugin drives the device. Each layer depends only on the one below it, which is what lets one framework reach many chips."
/>
