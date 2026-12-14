<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * A canary rollout, as two error-rate curves over half an hour. The stable release
	 * holds a low rate; the canary starts beside it, then shows a spike, and is rolled
	 * back. The shape is the lesson: the canary is a slice of traffic that limits the
	 * blast radius and gives the signals a chance to speak before everyone is affected.
	 * Illustrative, not a measurement.
	 */
	const minutes = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27];
	const data = minutes.map((m) => ({
		m,
		stable: 0.2,
		canary: m < 9 ? 0.22 : m < 15 ? 2.4 : m < 18 ? 0.9 : 0.2,
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>A canary catches it early</h3>
		<p class="lede">
			Error rate, percent, for the stable release and a canary over half an hour. Illustrative of the
			shape, not a measurement.
		</p>
	</div>

	<LineChart
		data={data}
		x="m"
		series={[
			{ key: 'stable', label: 'stable', color: 'var(--chart-2)' },
			{ key: 'canary', label: 'canary', color: 'var(--copper)' },
		]}
		axis={true}
		grid={true}
		legend={false}
		padding={{ top: 10, right: 18, bottom: 28, left: 42 }}
		height={340}
	/>
	<div class="legend">
		<span><i style="background: var(--chart-2)"></i>stable</span>
		<span><i style="background: var(--copper)"></i>canary</span>
	</div>
	<p class="axis-note tabular">x: minutes &nbsp; y: error rate (%)</p>

	<figcaption>
		The canary takes a small, representative slice of traffic, so a bad build costs a small fraction of
		the requests while the error rate says what is wrong. A rollout that watches the canary and
		rolls back on a threshold turns a potential outage into a few minutes at five percent. The same
		idea, applied without an automated gate, is a rollout that waits for a human to notice, which is
		the same thing with a longer blast radius.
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
