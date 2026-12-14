<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Collision probability for a fixed minimum contention window as the number of
	 * contending stations grows. The model asks how often two or more of n stations
	 * pick the same backoff slot out of sixteen, which is 1 minus the chance they all
	 * pick different slots. It is a model, not a measurement, and it ignores that
	 * stations only contend when the channel goes idle, so real collision rates are
	 * lower. The shape is the point: contention rises fast, then saturates.
	 */
	const W = 16;
	const data: { stations: number; collision: number }[] = [];
	for (let n = 2; n <= 20; n++) {
		let distinct = 1;
		for (let k = 0; k < n; k++) distinct *= (W - k) / W;
		data.push({ stations: n, collision: Number((100 * (1 - Math.max(0, distinct))).toFixed(1)) });
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Contention rises fast, then saturates</h3>
		<p class="lede">
			Chance two or more stations pick the same backoff slot, against the number contending, for
			sixteen slots. An illustrative model.
		</p>
	</div>

	<LineChart
		data={data}
		x="stations"
		series={[{ key: 'collision', label: 'collision chance (%)', color: 'var(--chart-7)' }]}
		axis={true}
		grid={true}
		legend={false}
		padding={{ top: 10, right: 18, bottom: 30, left: 40 }}
		height={340}
	/>

	<p class="axis-note tabular">x: contending stations &nbsp; y: collision chance (%)</p>
	<figcaption>
		Two stations barely collide, and a dozen collide constantly at a fixed window. The fix is the
		protocol's own: every collision doubles the window, so a crowded channel backs off further until
		the collisions thin out. The cost is time. That is why the tail latency on a WiFi link is far
		worse than the average, and why a wireless path is a poor place for anything with a deadline.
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
