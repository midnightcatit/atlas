<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * The cost of a lookup as a slider and a curve: slide n on a log axis and watch the
	 * three shapes. A linear scan grows with every item, a balanced tree and a binary
	 * search add one step each time n doubles, and a hash lookup stays flat on average.
	 * This is the module's whole method drawn: write down the operation, then pick the
	 * structure whose curve lines up.
	 */
	const series = [
		{ label: 'linear scan', color: 'var(--copper)', fn: (n: number) => n },
		{ label: 'tree or binary search', color: 'var(--signal)', fn: (n: number) => Math.log2(n) + 1 },
		{ label: 'hash lookup', color: 'var(--chart-4)', fn: () => 1 },
	];

	const fmtCount = (v: number) => {
		if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}M`;
		if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
		return `${Math.round(v)}`;
	};
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The curve, not the constant</h3>
		<p class="lede">
			Slide n on a log axis. A linear scan grows with every item, a balanced tree and a binary search
			add one step each time n doubles, and a hash lookup stays flat. The gap between the curves is why
			the structure you pick decides the work the program does.
		</p>
	</div>

	<SliderCurve
		xMin={1}
		xMax={1000000}
		xScale="log"
		xLabel="n (items)"
		yScale="log"
		yLabel="operations"
		{series}
		formatX={fmtCount}
		formatY={fmtCount}
	/>

	<figcaption>
		The complexity sets the curve and the cache sets the constant, which is why the chart is a starting
		point and not the answer. A hash lookup beats a scan only when the table has room to breathe, and a
		flat array often beats a tree at small n because the memory system likes it. Write down the
		operations and how often they run, then pick the shape that fits.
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
