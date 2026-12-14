<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * How many times each received byte is copied, by receive path. A plain socket
	 * pays two software copies, one into the socket buffer and one into the
	 * application. io_uring and AF_XDP remove one. DPDK and RDMA remove both. The
	 * counts are the model this module teaches, and the lab encodes them.
	 */
	const paths = [
		{ name: 'socket', copies: 2 },
		{ name: 'io_uring', copies: 1 },
		{ name: 'AF_XDP', copies: 1 },
		{ name: 'DPDK', copies: 0 },
		{ name: 'RDMA', copies: 0 },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The bill is the copies</h3>
		<p class="lede">Software copies of each received byte, by path. Zero-copy AF_XDP and DPDK differ in who owns the driver, not in copies.</p>
	</div>

	<BarChart
		data={paths}
		x="name"
		y="copies"
		series={[{ key: 'copies', label: 'copies per byte', color: 'var(--chart-5)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 24, left: 36 }}
		height={340}
	/>

	<figcaption>
		Each copy is a read and a write of every byte through the cache. At a million messages a second, a saved copy is a saved pass over the data. The path you choose is the copy count you accept.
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
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
