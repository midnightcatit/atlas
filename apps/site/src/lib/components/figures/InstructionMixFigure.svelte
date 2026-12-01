<script lang="ts">
	/**
	 * The instruction mix a workload actually runs, drawn. Loads and branches are a
	 * large fraction of real code, which is why a load-to-use delay and a
	 * mispredicted branch show up so often in a profile. Numbers are indicative of
	 * common integer workloads, not a benchmark.
	 */
	const mix = [
		{ name: 'ALU and logic', pct: 40, tone: 'alu' },
		{ name: 'Load', pct: 26, tone: 'load' },
		{ name: 'Branch', pct: 18, tone: 'branch' },
		{ name: 'Store', pct: 10, tone: 'store' },
		{ name: 'Other', pct: 6, tone: 'other' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>What a program is actually made of</h3>
		<p class="lede">Rough share of dynamic instructions in a typical integer workload.</p>
	</div>

	<svg viewBox="0 0 460 200" role="img" aria-label="Bar chart of instruction mix: ALU 40 percent, load 26, branch 18, store 10, other 6">
		{#each mix as m, i (m.name)}
			{@const y = 16 + i * 36}
			<text class="rowlab" x="0" y={y + 15}>{m.name}</text>
			<rect class="track" x="150" y={y} width="250" height="20" rx="4" />
			<rect class="bar {m.tone}" x="150" y={y} width={(m.pct / 40) * 250} height="20" rx="4" />
			<text class="pct tabular" x={150 + (m.pct / 40) * 250 + 8} y={y + 15}>{m.pct}%</text>
		{/each}
	</svg>
	<figcaption>
		Loads and branches together are nearly half of what runs. That is why the two facts worth knowing about a
		CPU are how long a load takes to arrive and what happens on a branch, and why the ISA that makes those
		cheap is the one that wins.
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
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 34rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.rowlab {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.track {
		fill: var(--sunken);
	}
	.bar.alu {
		fill: var(--chart-2);
	}
	.bar.load {
		fill: var(--chart-5);
	}
	.bar.branch {
		fill: var(--chart-3);
	}
	.bar.store {
		fill: var(--chart-4);
	}
	.bar.other {
		fill: var(--chart-8);
	}
	.pct {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
</style>
