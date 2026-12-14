<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * The percentile curve: sort the samples ascending and read the value at each
	 * rank. The curve is flat and cheap across the common case and climbs steeply
	 * in the tail, so the eye reads the tail cost the average hides. Points are
	 * generated from an illustrative log-normal-ish shape, not a measurement.
	 */
	function latencyUs(p: number): number {
		// A shape with a heavy right tail, chosen to make the point read clearly.
		const u = p / 100;
		return Number((0.6 + 22 * Math.pow(u, 6)).toFixed(3));
	}

	const points = [0, 10, 25, 50, 75, 90, 95, 99, 99.5, 99.9, 99.99].map((p) => ({
		p,
		us: latencyUs(p),
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Flat where it is common, steep where it hurts</h3>
		<p class="lede">Latency at each percentile of the distribution, in microseconds. Illustrative curve.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="p"
			series={[{ key: 'us', label: 'latency', color: 'var(--chart-3)' }]}
			xDomain={[0, 100]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={340}
		/>
	</div>
	<div class="legend"><span><i style="background: var(--chart-3)"></i>latency at percentile</span></div>
	<p class="axis-note tabular">x: percentile &nbsp; y: latency (µs)</p>

	<figcaption>
		The curve is the histogram seen from the other side. It stays near the floor through the median and then turns almost vertical: the last tenth of a percent costs tens of times the common case. Control that bend and you have controlled the system.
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
	.plot {
		margin-top: 0.6rem;
	}
	.legend {
		display: flex;
		gap: 1.2rem;
		margin-top: 0.5rem;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.legend i {
		width: 0.8rem;
		height: 3px;
		border-radius: 2px;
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
