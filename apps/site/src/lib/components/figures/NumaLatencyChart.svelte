<script lang="ts">
	import { BarChart } from 'layerchart';

	/**
	 * Local against remote memory latency on a two-socket machine. Local is a
	 * normal DRAM access; remote crosses the inter-socket link and back. The values
	 * are typical and rounded, not a datasheet, and the exact ratio moves with the
	 * generation and the topology. What does not move is that remote is the more
	 * expensive access, so keeping the working set local is worth real effort.
	 */
	const data = [
		{ name: 'local DRAM', ns: 90 },
		{ name: 'remote DRAM', ns: 145 },
		{ name: 'remote, loaded link', ns: 220 },
	];

	const table = [
		{ name: 'L1 hit', ns: 'about 1' },
		{ name: 'L3 hit', ns: 'about 15' },
		{ name: 'local DRAM', ns: 'about 90' },
		{ name: 'remote DRAM', ns: 'about 145' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>The other socket is the expensive one</h3>
		<p class="lede">Memory latency by where the data lives, in nanoseconds. Illustrative, for a two-socket server.</p>
	</div>

	<BarChart
		data={data}
		x="name"
		y="ns"
		series={[{ key: 'ns', label: 'latency (ns)', color: 'var(--chart-5)' }]}
		axis={true}
		grid={true}
		legend={false}
		props={{
			xAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			yAxis: { tickLength: 0, stroke: 'var(--hairline)', fill: 'var(--steel)' },
			grid: { y: { stroke: 'var(--hairline)', strokeWidth: 1 } },
			bars: { radius: 3 },
		}}
		padding={{ top: 10, right: 16, bottom: 30, left: 40 }}
		height={210}
	/>
	<p class="axis-note tabular">y: latency (ns) &nbsp; a loaded inter-socket link widens the gap further</p>

	<table>
		<caption class="eyebrow">Where the levels sit, for scale</caption>
		<thead>
			<tr><th>level</th><th>typical latency</th></tr>
		</thead>
		<tbody>
			{#each table as r (r.name)}
				<tr><td>{r.name}</td><td>{r.ns}</td></tr>
			{/each}
		</tbody>
	</table>

	<figcaption>
		Remote DRAM is the most expensive level a program can reach, above local DRAM, and it can approach an L3 miss plus a read of the far bank. Place the hot data locally and the whole curve comes down.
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
		max-width: 42rem;
	}
	.axis-note {
		margin: 0.4rem 0 0;
		font-size: 0.7rem;
		color: var(--steel);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		margin-top: 1rem;
		font-size: 0.83rem;
	}
	caption {
		text-align: left;
		margin-bottom: 0.4rem;
	}
	th,
	td {
		text-align: left;
		padding: 0.35rem 0.6rem;
		border-bottom: 1px solid var(--hairline);
		font-family: var(--font-data);
		font-variant-numeric: tabular-nums;
	}
	th {
		color: var(--steel);
		font-weight: 500;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
