<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * How long a switch holds a frame, in microseconds, against frame size. A
	 * store-and-forward switch must receive the whole frame before it can check the
	 * checksum and forward it, so its latency grows with the frame. The line is the
	 * transmission time of the frame at each rate, which is a model, not a measurement
	 * of any switch. A cut-through switch forwards after the header and skips the
	 * wait, which is the whole trade between the two designs.
	 */
	const sizes = [64, 128, 256, 512, 768, 1024, 1280, 1518];
	const data = sizes.map((bytes) => ({
		bytes,
		g1: Number(((bytes * 8) / 1_000).toFixed(3)),
		g10: Number(((bytes * 8) / 10_000).toFixed(3)),
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Store and forward waits for the whole frame</h3>
		<p class="lede">
			Frame transmission time against frame size at 1 Gbit/s and 10 Gbit/s, in microseconds. A
			model of the wire time, not a switch datasheet.
		</p>
	</div>

	<LineChart
		data={data}
		x="bytes"
		series={[
			{ key: 'g1', label: '1 Gbit/s', color: 'var(--chart-2)' },
			{ key: 'g10', label: '10 Gbit/s', color: 'var(--chart-4)' },
		]}
		axis={true}
		grid={true}
		legend={true}
		padding={{ top: 10, right: 18, bottom: 30, left: 40 }}
		height={230}
	/>

	<p class="axis-note tabular">x: frame size (bytes) &nbsp; y: transmission time (µs)</p>
	<figcaption>
		A bigger frame costs more wire time and, at a store-and-forward switch, more queueing wait. A
		cut-through switch forwards after it has read the header and never waits for the checksum, so
		its latency barely moves with frame size, at the price of forwarding a frame it has not yet
		verified. At a busy switch the wait that matters is usually the queue, not the wire.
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
