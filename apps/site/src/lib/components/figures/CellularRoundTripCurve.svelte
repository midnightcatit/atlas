<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * The cellular round trip as a slider and a curve: slide the distance and watch two
	 * budgets that barely move. The delay is the machinery, the device, the scheduler,
	 * the radio, the transport, and the core, and only a sliver of it is the journey
	 * through the air. The terms are the lab's LTE-like and 5G-like budgets, and the
	 * propagation is the speed of light both ways. The vertical gap is the shorter slot.
	 */
	const LIGHT_US_PER_KM = 3.3356;
	const LTE_TERMS_US = 1500 + 2000 + 8000 + 5000 + 6000;
	const NR_TERMS_US = 1000 + 500 + 4000 + 2500 + 3000;
	const trip = (km: number) => 2 * LIGHT_US_PER_KM * km;
	const toMs = (us: number) => us / 1000;

	const series = [
		{ label: 'LTE', color: 'var(--chart-5)', fn: (km: number) => toMs(trip(km) + LTE_TERMS_US) },
		{ label: '5G NR', color: 'var(--signal)', fn: (km: number) => toMs(trip(km) + NR_TERMS_US) },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>A cellular round trip is machinery, not distance</h3>
		<p class="lede">
			Slide the distance. Both budgets barely move, because over a few hundred kilometres the journey
			through the air is microseconds and the delay is the device, the scheduler, the radio, the
			transport, and the core. The gap between the two lines is what the shorter 5G slot bought.
		</p>
	</div>

	<SliderCurve
		xMin={0}
		xMax={200}
		xLabel="distance (km)"
		yLabel="round trip (ms)"
		{series}
		formatX={(x) => `${Math.round(x)} km`}
		formatY={(y) => `${y.toFixed(1)} ms`}
	/>

	<figcaption>
		Propagation over a few kilometres is a rounding error next to the machinery, which is why a wider
		channel raises the rate and leaves the round trip where it was. The two budgets are separate: the
		rate is set by bandwidth, and the speed of light is not the thing to optimise.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
