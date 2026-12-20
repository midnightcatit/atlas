<script lang="ts">
	import SpotExercise from '$lib/components/interactive/SpotExercise.svelte';
	import { SPOT_BACKTEST } from '$lib/components/interactive/spotExercises';

	/**
	 * The spot-it exercise for backtesting: find the line that reads a price the
	 * trade could not have had. The module calls look-ahead the most common and
	 * most invisible way a backtest is wrong, and this is that bug in one small
	 * loop, the subtle kind that uses today's close to trade today's open.
	 */
</script>

<SpotExercise
	exercise={SPOT_BACKTEST}
	lede="Look-ahead bias rarely looks like using tomorrow's price. Here it is the quiet kind: the signal reads today's close, but the trade fills at today's open, which comes first."
	caption="The open prints before the close, so a signal built from today's close is information the trade did not have when it was placed. The code reads as correct, which is why this one survives review. Decide from yesterday's close and fill at today's open, and the loop stops measuring hindsight."
/>
