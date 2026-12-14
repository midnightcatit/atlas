<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Burn rate against the clock. A burn rate of one spends the month's error budget
	 * exactly over the month; fourteen spends it in about fifty-one hours, which is
	 * why a fast burn is worth waking someone for and a slow one is not. Drag or race
	 * the hour and watch how much sooner the fast burn runs out. Illustrative 30-day
	 * window.
	 */
	const window_hours = 30 * 24;
	const series = [
		{ label: '14x burn (budget gone in ~51 h)', color: 'var(--copper)', fn: (h: number) => Math.min(1, (14 * h) / window_hours) },
		{ label: '1x burn (paced for the month)', color: 'var(--chart-4)', fn: (h: number) => h / window_hours },
	];
	const pct = (y: number) => `${Math.round(y * 100)}%`;
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>How fast is the budget burning</h3>
		<p class="lede">
			Fraction of the month's error budget spent, against hours into a thirty-day window. A burn
			rate of one reaches the end at the month; fourteen finishes the budget in about two days.
		</p>
	</div>
	<SliderCurve
		xMin={0}
		xMax={720}
		xLabel="hours into the 30-day window"
		yLabel="budget spent"
		{series}
		formatX={(x) => `${Math.round(x)} h`}
		formatY={pct}
		race
	/>
	<figcaption>
		The slope is the burn rate. A multi-window alert fires only when a short window and a long
		window are both over the threshold, so a brief spike that clears does not page anyone, but a
		steady fourteen-times burn does, long before the month is out.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.8rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
