<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The cost of a few cloud network hops, log10 microseconds. Same-zone and
	 * cross-zone are the floor; a load balancer and a NAT gateway add processing;
	 * a TLS handshake and a cross-region or cross-ocean leg are the large terms.
	 * Typical and illustrative, not a measurement of any one link.
	 */
	const hops = [
		{ name: 'same zone', us: 300 },
		{ name: 'cross zone', us: 800 },
		{ name: 'through load balancer', us: 1000 },
		{ name: 'NAT gateway', us: 500 },
		{ name: 'TLS handshake', us: 30_000 },
		{ name: 'cross region', us: 30_000 },
		{ name: 'cross ocean', us: 110_000 },
	];
	const data = hops.map((h) => ({ name: h.name, v: Number(Math.log10(h.us).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Hops are not equal</h3>
		<p class="lede">Typical cost of a few cloud network hops, log10 microseconds. Illustrative, not a datasheet.</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 µs', color: 'var(--chart-1)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 56, left: 40 }}
		height={250}
	/>
	<p class="axis-note tabular">y: log10 microseconds &nbsp; 1,000 µs is 1 ms, 100,000 µs is 100 ms</p>

	<figcaption>
		Inside a zone the floor is a fraction of a millisecond, and the balancer and the NAT gateway add processing on top of it.
		A TLS handshake is tens of milliseconds once per connection, which is why connection reuse matters. A cross-region or
		cross-ocean leg is the large term and no code change removes it, because it is distance. The useful habit is to add up the
		hops a request actually takes and find the largest, which is almost never the one you would guess.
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
