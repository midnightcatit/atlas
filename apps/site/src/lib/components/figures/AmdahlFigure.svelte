<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Amdahl's law as a slider. Set the fraction of the run you make faster and read
	 * the ceiling on the overall speedup. Improving half of a section that is five
	 * percent of the whole buys two and a half percent overall, however fast the
	 * section becomes, which is why the effort belongs where the time actually is.
	 */
	function speedup(p: number, s: number): number {
		return 1 / (1 - p + p / s);
	}

	const series = [
		{ label: 'part 2x faster', color: 'var(--chart-1)', fn: (p: number) => speedup(p, 2) },
		{ label: 'part 5x faster', color: 'var(--chart-2)', fn: (p: number) => speedup(p, 5) },
		{ label: 'part 20x faster', color: 'var(--chart-3)', fn: (p: number) => speedup(p, 20) },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The ceiling on a partial win</h3>
		<p class="lede">
			Drag the fraction of the run you improve and watch the overall speedup. The gain is capped by the
			part's share, not by how fast you make the part.
		</p>
	</div>

	<SliderCurve
		xMin={0}
		xMax={1}
		xLabel="fraction of the run improved"
		yLabel="overall speedup"
		{series}
		formatX={(p) => `${Math.round(p * 100)}%`}
		formatY={(y) => `${y.toFixed(1)}x`}
	/>

	<figcaption>
		Amdahl's law: the speedup from improving a part is bounded by how much of the run that part takes. A
		section that is five percent of the run, improved by half, buys 2.5 percent overall, and improving
		that same section twentyfold still buys under five percent. Profile first, and spend the effort on
		the part that dominates.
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
