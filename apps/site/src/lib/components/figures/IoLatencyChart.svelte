<script lang="ts">
	/**
	 * The cost of leaving the chip, on a log axis. Each bar is one level of the
	 * memory and I/O hierarchy, from an L1 hit to a round trip across an ocean.
	 * Drawn as a log-scaled SVG because the whole point is the eight orders of
	 * magnitude between them, and a linear axis would flatten everything below the
	 * disk into a single line. Numbers are illustrative of common hardware, not a
	 * benchmark: they follow the well-known latency table (Dean, Norvig) and
	 * typical NVMe and HDD figures.
	 */
	type Level = { name: string; ns: number; label: string; tone: string };

	const levels: Level[] = [
		{ name: 'L1 cache hit', ns: 1, label: '1 ns', tone: 'onchip' },
		{ name: 'DRAM access', ns: 100, label: '100 ns', tone: 'memory' },
		{ name: 'SSD random 4K read', ns: 100_000, label: '100 µs', tone: 'storage' },
		{ name: 'Datacentre round trip', ns: 500_000, label: '500 µs', tone: 'network' },
		{ name: 'HDD random read', ns: 10_000_000, label: '10 ms', tone: 'storage' },
		{ name: 'WAN round trip (CA to NL)', ns: 150_000_000, label: '150 ms', tone: 'network' },
	];

	// Log placement: the left edge is 1 ns, the right edge is 1 s, nine decades.
	const LEFT = 176;
	const WIDTH = 320;
	const DECADES = 9;
	const ROW = 34;
	const TOP = 14;

	const x = (ns: number) => LEFT + (Math.log10(ns) / DECADES) * WIDTH;

	const ticks = [
		{ ns: 1, label: '1 ns' },
		{ ns: 1e3, label: '1 µs' },
		{ ns: 1e6, label: '1 ms' },
		{ ns: 1e9, label: '1 s' },
	];
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Chart</p>
		<h3>Every step off the chip costs orders of magnitude</h3>
		<p class="lede">Illustrative latency of one access at each level, on a log scale.</p>
	</div>

	<svg
		viewBox="0 0 560 250"
		role="img"
		aria-label="Log-scale bar chart of latency: L1 cache hit 1 nanosecond, DRAM 100 nanoseconds, SSD random read 100 microseconds, datacentre round trip 500 microseconds, hard disk random read 10 milliseconds, wide-area network round trip 150 milliseconds"
	>
		{#each ticks as t (t.label)}
			<line
				class="grid"
				x1={x(t.ns)}
				y1={TOP}
				x2={x(t.ns)}
				y2={TOP + levels.length * ROW}
			/>
			<text class="tick" x={x(t.ns)} y={TOP + levels.length * ROW + 17} text-anchor="middle">
				{t.label}
			</text>
		{/each}

		{#each levels as lv, i (lv.name)}
			{@const y = TOP + i * ROW + 4}
			{@const w = Math.max(3, x(lv.ns) - LEFT)}
			<text class="rowlab" x="0" y={y + 15}>{lv.name}</text>
			<rect class="bar {lv.tone}" x={LEFT} y={y} width={w} height="20" rx="3" />
			<text class="val tabular" x={LEFT + w + 8} y={y + 15}>{lv.label}</text>
		{/each}
	</svg>

	<div class="legend">
		<span><i style="background: var(--chart-4)"></i>On chip</span>
		<span><i style="background: var(--chart-2)"></i>Memory</span>
		<span><i style="background: var(--chart-5)"></i>Storage</span>
		<span><i style="background: var(--chart-7)"></i>Network</span>
	</div>

	<figcaption>
		A cache hit is one nanosecond; a disk read is ten milliseconds. The device is not a little slower
		than memory, it is a different scale altogether, and that is the whole reason the first rule of I/O
		is to keep it off any path that has to be fast.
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
		margin: 0.7rem 0 0;
	}
	.grid {
		stroke: var(--hairline);
		stroke-width: 1;
		stroke-dasharray: 2 4;
	}
	.tick {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.rowlab {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.bar.onchip {
		fill: var(--chart-4);
	}
	.bar.memory {
		fill: var(--chart-2);
	}
	.bar.storage {
		fill: var(--chart-5);
	}
	.bar.network {
		fill: var(--chart-7);
	}
	.val {
		font-size: 11px;
		fill: var(--steel);
	}
	.legend {
		display: flex;
		gap: 1.1rem;
		flex-wrap: wrap;
		margin-top: 0.6rem;
		font-size: 0.78rem;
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
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
