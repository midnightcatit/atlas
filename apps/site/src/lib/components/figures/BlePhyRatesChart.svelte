<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The Bluetooth physical layers by raw bit rate, in megabits per second. BLE has
	 * a slow coded mode for reach, a one megabit mode, and a two megabit mode for
	 * speed. Classic Bluetooth has its own basic and enhanced rates. The gaps are the
	 * whole point of the design: the same radio can be slow and long or fast and
	 * short, and the link picks.
	 */
	const data = [
		{ name: 'LE Coded S8', rate: 0.125, color: 'var(--chart-7)' },
		{ name: 'LE Coded S2', rate: 0.5, color: 'var(--chart-6)' },
		{ name: 'LE 1M', rate: 1, color: 'var(--chart-2)' },
		{ name: 'LE 2M', rate: 2, color: 'var(--chart-4)' },
		{ name: 'Classic BR', rate: 1, color: 'var(--steel)' },
		{ name: 'Classic EDR 2M', rate: 2, color: 'var(--steel)' },
		{ name: 'Classic EDR 3M', rate: 3, color: 'var(--steel)' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>One radio, several speeds</h3>
		<p class="lede">
			Bluetooth physical layer rates in megabits per second. Nominal air rates, not application
			throughput, which is well below these.
		</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="rate"
		series={[{ key: 'rate', label: 'Mbit/s', color: 'var(--chart-1)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
		}}
		padding={{ top: 10, right: 16, bottom: 60, left: 36 }}
		height={240}
	/>

	<figcaption>
		The coded mode spreads each bit over several symbols so the link reaches further, and pays in
		rate. The two megabit mode does the reverse. A BLE link uses whichever mode fits the distance
		and the power budget, and the application sees the result as throughput and reach rather than
		as a setting.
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
