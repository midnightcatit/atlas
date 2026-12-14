<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The work a generic attack needs, in log2 operations, for a preimage and for a
	 * collision, by hash output size. The preimage cost is the output size; the
	 * collision cost is half of it, from the birthday bound. These are exact under
	 * the generic model, not measurements of a particular machine, and they say
	 * nothing about a specific hash being broken in a smarter way.
	 */
	const rows = [
		{ hash: 'MD5 (128)', preimage: 128, collision: 64 },
		{ hash: 'SHA-1 (160)', preimage: 160, collision: 80 },
		{ hash: 'SHA-256 (256)', preimage: 256, collision: 128 },
	];
	const data = rows.map((r) => ({ ...r }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Why half the bits matter</h3>
		<p class="lede">
			log2 operations for a generic preimage attack and a generic collision attack. Exact under the
			generic model, not a measurement.
		</p>
	</div>

	<BarChart
		data={data}
		x="hash"
		series={[
			{ key: 'preimage', label: 'preimage (2^bits)', color: 'var(--chart-1)' },
			{ key: 'collision', label: 'collision (2^(bits/2))', color: 'var(--copper)' },
		]}
		axis={true}
		grid={true}
		legend={true}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 40 }}
		height={360}
	/>
	<p class="axis-note tabular">x: hash and output bits &nbsp; y: log2 operations</p>

	<figcaption>
		Finding an input that hashes to a given value costs about 2^bits tries. Finding any two inputs
		with the same hash costs about 2^(bits/2), because the birthday bound lets you compare every pair
		of a smaller set. That halving is why a 256-bit hash gives about 128 bits of collision resistance,
		and why a 128-bit hash is too weak for signatures even though 128 bits sounds like a lot.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 40rem;
	}
	.axis-note {
		margin: 0.4rem 0 0;
		font-size: 0.7rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
