<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * The cost ladder from a function call up to a blocking syscall, as a
	 * layerchart bar chart. The values span about four orders of magnitude, so they
	 * are plotted as log10 of nanoseconds. The numbers are typical and rounded, not
	 * a datasheet: they move with the CPU, the kernel, and the mitigation flags.
	 */
	const steps = [
		{ name: 'call', ns: 2, label: '~2 ns' },
		{ name: 'vDSO clock', ns: 20, label: '~20 ns' },
		{ name: 'getpid', ns: 80, label: '~80 ns' },
		{ name: 'read (warm)', ns: 300, label: '~300 ns' },
		{ name: 'context switch', ns: 3000, label: '~3 µs' },
		{ name: 'read (cold disk)', ns: 5_000_000, label: '~5 ms' },
	];
	const data = steps.map((s) => ({ name: s.name, v: Number(Math.log10(s.ns).toFixed(2)), label: s.label }));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The cost of crossing, in one ladder</h3>
		<p class="lede">Typical cost by kind of call, as log10 nanoseconds. Illustrative, not a datasheet.</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="v"
		series={[{ key: 'v', label: 'log10 ns', color: 'var(--chart-5)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 40, left: 36 }}
		height={230}
	/>

	<figcaption>
		A function call and a vDSO clock read cost almost nothing. A real syscall that does little costs tens to a
		hundred nanoseconds. The expensive entries are the calls that wait: a switch to another thread, or a trip to
		a device. The job on a hot path is to remove the crossings, not to make each one faster.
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
