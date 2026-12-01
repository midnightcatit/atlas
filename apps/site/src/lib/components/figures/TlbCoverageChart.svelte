<script lang="ts">
	import { LineChart } from 'layerchart';

	/**
	 * TLB reach, drawn. Reach is entries times page size, so it grows in a straight
	 * line with the page size, and a huge page moves the same entry count much
	 * further. Both axes are log2 so the line stays readable across the range from
	 * 4 KiB to 1 GiB pages. The counts are illustrative of a recent Intel core
	 * (64-entry L1 dTLB, 1536-entry L2 TLB), not a datasheet for one part.
	 */
	const SIZES = [
		{ label: '4 KiB', kib: 4 },
		{ label: '64 KiB', kib: 64 },
		{ label: '2 MiB', kib: 2048 },
		{ label: '16 MiB', kib: 16384 },
		{ label: '1 GiB', kib: 1048576 },
	];

	const L1 = 64;
	const L2 = 1536;

	const points = SIZES.map((s) => ({
		x: Math.log2(s.kib),
		l1: Math.log2(L1 * s.kib),
		l2: Math.log2(L2 * s.kib),
	}));

	/** A reach in KiB, written in the largest unit that keeps it readable. */
	function human(kib: number): string {
		if (kib < 1024) return `${kib} KiB`;
		const mib = kib / 1024;
		if (mib < 1024) return `${mib} MiB`;
		const gib = mib / 1024;
		if (gib < 1024) return `${gib} GiB`;
		return `${(gib / 1024).toFixed(1)} TiB`;
	}

	const rows = SIZES.map((s) => ({
		label: s.label,
		l1: human(L1 * s.kib),
		l2: human(L2 * s.kib),
	}));
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Reach grows with the page size, not the entry count</h3>
		<p class="lede">How much memory a TLB covers, for two entry counts, as the page size grows.</p>
	</div>
	<div class="plot">
		<LineChart
			data={points}
			x="x"
			series={[
				{ key: 'l1', label: 'L1 dTLB, 64 entries', color: 'var(--chart-1)' },
				{ key: 'l2', label: 'L2 TLB, 1536 entries', color: 'var(--chart-3)' },
			]}
			xDomain={[0, 22]}
			yDomain={[6, 32]}
			axis={true}
			grid={true}
			legend={false}
			padding={{ top: 10, right: 18, bottom: 28, left: 46 }}
			height={220}
		/>
	</div>
	<div class="legend">
		<span><i style="background: var(--chart-1)"></i>L1 dTLB, 64 entries</span>
		<span><i style="background: var(--chart-3)"></i>L2 TLB, 1536 entries</span>
	</div>
	<p class="axis-note tabular">x: page size (log2 KiB) &nbsp; y: TLB reach (log2 KiB)</p>

	<table>
		<caption class="eyebrow">The same reach in real units</caption>
		<thead>
			<tr><th>page size</th><th>64 entries</th><th>1536 entries</th></tr>
		</thead>
		<tbody>
			{#each rows as r (r.label)}
				<tr><td>{r.label}</td><td>{r.l1}</td><td>{r.l2}</td></tr>
			{/each}
		</tbody>
	</table>

	<figcaption>
		The two lines are parallel: the entry count sets the height, the page size sets the slope. Going
		from 4 KiB to 2 MiB pages moves the 64-entry line from 256 KiB of reach to 128 MiB.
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
