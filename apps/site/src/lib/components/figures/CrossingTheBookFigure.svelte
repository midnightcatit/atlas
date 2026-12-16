<script lang="ts">
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';

	/**
	 * One incoming order crossing the book, step by step. A buy of 1000 at 10002
	 * walks the ask side from the best price up, filling each level at the resting
	 * order's price, until it is full. The prices, sizes, and fill order are the
	 * lab's matching engine run by hand, so the resting price rule and partial fills
	 * are visible rather than asserted.
	 */
	const steps = [
		{
			label: 'A buy arrives',
			detail:
				'Buy 1000 at 10002. Its limit is at or above the best ask, so it is marketable and crosses immediately.',
		},
		{
			label: 'Crosses the best ask',
			detail:
				'The best ask is 10001 with 300 resting. All 300 fill at 10001, the resting order price, not the incoming limit. The incoming order has 700 left.',
		},
		{
			label: 'Fills the next level',
			detail:
				'The 10001 level is now empty, so the best ask is 10002 with 800 resting. The remaining 700 fill at 10002.',
		},
		{
			label: 'Filled, nothing rests',
			detail:
				'300 plus 700 is the full 1000, so the buy is filled and no remainder rests in the book. The best ask is now 10003 with 1200.',
		},
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Crossing the book</h3>
		<p class="lede">
			One buy of 1000 at 10002 against asks at 10001, 10002 and 10003. Step through the match and
			watch it walk the levels, filling each at the resting price.
		</p>
	</div>

	<TimelineStepper {steps} />

	<figcaption>
		The engine takes the best opposite price first and the oldest order at that price first, and every
		trade prints at the resting order's price, never the incoming one. When the order is bigger than
		the level, it fills part of it, moves to the next level, and rests any remainder. That serial,
		price-time rule is what makes the result deterministic and lets every participant rebuild the same
		book.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
