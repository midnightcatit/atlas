<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * Load as a signal. As offered load rises, throughput climbs to the device's
	 * capacity and then flattens, while the pending work (the execution time still
	 * queued) stays modest and then climbs steeply past the knee. The knee is where
	 * a service sheds: past it, more offered load buys no more throughput and only
	 * raises the backlog. The numbers are an illustrative model.
	 */
	const loads = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3];
	const capacity = 1.0;
	const knee = 0.8;
	const points = loads.map((l) => {
		const throughput = Math.min(l, capacity);
		const pending = l <= knee ? l * 0.15 : 0.12 + (l - knee) * 4;
		return {
			load: l,
			throughput: Number(throughput.toFixed(2)),
			pending: Number(pending.toFixed(2)),
		};
	});
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Throughput flattens, pending work does not</h3>
		<p class="lede">
			Offered load on the x axis. Throughput and queued execution time on the y axis. Illustrative model.
		</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="load"
			series={[
				{ key: 'throughput', label: 'throughput (work done)', color: 'var(--chart-1)' },
				{ key: 'pending', label: 'pending work (execution time queued)', color: 'var(--chart-5)' },
			]}
			xDomain={[0, 1.3]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={280}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>throughput (work done)</span>
		<span><i style="background: var(--chart-5)"></i>pending work (execution time queued)</span>
	</div>
	<p class="axis-note tabular">x: offered load (1.0 is device capacity) &nbsp; y: normalized</p>

	<figcaption>
		Throughput is linear until the device saturates at load 1.0 and then flat: offering more work past that point buys nothing. Pending work tells a different story. It stays low until the knee near 0.8 and then climbs without stopping, because work arrives faster than the device drains it. Counting requests would show a smooth line; measuring the work shows the knee. A shedding decision reads the pending work and cuts low-priority work at the knee, before the backlog takes the whole device down.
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
		max-width: 44rem;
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
		flex-wrap: wrap;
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
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
		max-width: 46rem;
	}
</style>
