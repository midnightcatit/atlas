<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Connection events per second against the connection interval. The relation is
	 * arithmetic, one divided by the interval, and it shows the trade directly: a
	 * seven-and-a-half millisecond interval wakes the radio 133 times a second, and a
	 * half-second interval wakes it twice. Latency and power move in opposite
	 * directions along the same axis.
	 */
	const intervals = [7.5, 10, 15, 20, 30, 50, 100, 200, 500, 1000, 2000, 4000];
	const data = intervals.map((ms) => ({ ms, events: Number((1000 / ms).toFixed(2)) }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Latency and battery are the same dial</h3>
		<p class="lede">
			Connection events per second against the connection interval. Arithmetic from the interval,
			not a measurement.
		</p>
	</div>

	<LineChart
		data={data}
		x="ms"
		series={[{ key: 'events', label: 'events / s', color: 'var(--chart-3)' }]}
		axis={true}
		grid={true}
		legend={false}
		padding={{ top: 10, right: 18, bottom: 30, left: 40 }}
		height={340}
	/>

	<p class="axis-note tabular">x: connection interval (ms) &nbsp; y: connection events per second</p>
	<figcaption>
		The interval is the knob. Shortening it wakes the radio more often, which lowers the wait for
		the next exchange and raises the current draw. Lengthening it does the reverse. The other lever
		is slave latency, which lets the peripheral skip events it has nothing to say about and only
		rejoin when it does.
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
