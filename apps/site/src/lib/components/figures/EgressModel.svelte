<script lang="ts">
	import SliderCurve from '$lib/components/interactive/SliderCurve.svelte';

	/**
	 * Egress cost against volume. At an illustrative $0.09 per gigabyte, a hundred
	 * terabytes a month out is nine thousand dollars of transfer and nothing else. The
	 * flat line is a store that charges nothing for egress, which is a different shape
	 * of bill, not a discount.
	 */
	const series = [
		{ label: 'large cloud, $0.09 / GB out', color: 'var(--copper)', fn: (tb: number) => tb * 1000 * 0.09 },
		{ label: 'Cloudflare R2, zero egress', color: 'var(--chart-4)', fn: () => 0 },
	];
	function money(v: number): string {
		const n = Math.round(v);
		return '$' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	}
</script>

<figure class="chart">
	<div class="head">
		<p class="eyebrow">Interactive</p>
		<h3>Egress is a volume you choose by design</h3>
		<p class="lede">
			Cost to move data out per month, against terabytes out, at an illustrative nine cents a
			gigabyte. Drag or race the volume and watch the transfer line climb while the other stays at
			zero.
		</p>
	</div>
	<SliderCurve
		xMin={0}
		xMax={100}
		xLabel="egress per month (TB)"
		yLabel="transfer cost"
		{series}
		formatX={(x) => `${Math.round(x)} TB`}
		formatY={money}
		race
	/>
	<figcaption>
		The cost is linear in the volume, so the design decision is about where the bytes go, not how to
		negotiate a rate. Keeping the data and the compute in the same place, caching at the edge, and
		choosing a store without an egress charge are the levers, and all three are set when the
		architecture is drawn, not when the bill arrives.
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
