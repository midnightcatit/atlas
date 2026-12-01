<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Shannon's channel capacity: the most bits per second a band of a given width
	 * can carry, as a function of signal-to-noise ratio. The curve is C = B log2(1 +
	 * S/N) with B fixed at 1 Hz, so the y axis reads bits per second per hertz. The
	 * numbers come from the formula, not a measurement; the point is the shape, that
	 * capacity grows with the logarithm of power, so each extra dB buys less than the
	 * one before it.
	 */
	const data: { snr: number; capacity: number }[] = [];
	for (let db = -5; db <= 35; db += 2.5) {
		const linear = Math.pow(10, db / 10);
		data.push({ snr: db, capacity: Number(Math.log2(1 + linear).toFixed(3)) });
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Power is logarithmic, bandwidth is linear</h3>
		<p class="lede">
			Channel capacity against signal-to-noise ratio, in bits per second per hertz. A model from
			Shannon's formula, not a measurement.
		</p>
	</div>

	<LineChart
		data={data}
		x="snr"
		series={[{ key: 'capacity', label: 'bits/s/Hz', color: 'var(--chart-2)' }]}
		axis={true}
		grid={true}
		legend={false}
		padding={{ top: 10, right: 18, bottom: 30, left: 42 }}
		height={220}
	/>

	<p class="axis-note tabular">x: signal-to-noise ratio (dB) &nbsp; y: capacity (bits/s/Hz)</p>
	<figcaption>
		Adding signal power helps, and it helps by less and less. Doubling the bandwidth doubles the
		capacity exactly. That asymmetry is why the industry buys spectrum and not just amplifiers, and
		why a link at a poor signal-to-noise ratio gives up speed before it gives up the connection.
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
