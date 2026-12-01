<script lang="ts">
	/**
	 * The memory hierarchy as a stepped pyramid: a register at the top, then L1, L2,
	 * and L3, then DRAM, then the SSD. Width stands for capacity and the height
	 * gives each level a row, so the two things a reader needs to compare, size and
	 * latency, sit side by side. The numbers are typical for a server core and
	 * rounded: they move with the part, but the shape, roughly an order of
	 * magnitude per level, does not.
	 */
	const tiers = [
		{ name: 'Registers', size: '16 x 8 bytes', latency: 'under 1 cycle', tone: 't0' },
		{ name: 'L1 cache', size: '32 to 64 KiB', latency: 'about 4 cycles', tone: 't1' },
		{ name: 'L2 cache', size: '256 KiB to 2 MiB', latency: 'about 14 cycles', tone: 't2' },
		{ name: 'L3 cache', size: '8 to 32 MiB', latency: 'about 40 cycles', tone: 't3' },
		{ name: 'DRAM', size: 'gigabytes', latency: 'about 200 cycles', tone: 't4' },
		{ name: 'SSD', size: 'terabytes', latency: 'about 100,000 cycles', tone: 't5' },
	];

	const ROW = 56;
	const TOP = 14;
	const CX = 190;
	const W0 = 80;
	const DW = 44;

	/** Each tier with the four corners of its trapezoid, top width to bottom. */
	const bands = tiers.map((t, i) => {
		const wTop = W0 + i * DW;
		const wBot = W0 + (i + 1) * DW;
		const yTop = TOP + i * ROW;
		const yBot = yTop + ROW;
		const points = [
			[CX - wTop / 2, yTop],
			[CX + wTop / 2, yTop],
			[CX + wBot / 2, yBot],
			[CX - wBot / 2, yBot],
		]
			.map(([x, y]) => `${x},${y}`)
			.join(' ');
		return { ...t, points, y: yTop + ROW / 2 + 4, mid: CX + (wTop + wBot) / 4, right: 392 };
	});
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>One ladder, six rungs, each larger and slower</h3>
		<p class="lede">Typical capacity and latency of the levels a load walks down, register to SSD.</p>
	</div>
	<svg
		viewBox="0 0 620 360"
		role="img"
		aria-label="A pyramid of memory levels: registers, L1, L2, L3, DRAM and SSD, each wider and slower down, with size and latency labelled"
	>
		{#each bands as b (b.name)}
			<polygon class="tier {b.tone}" points={b.points} />
			<line class="leader" x1={b.mid} y1={b.y - 4} x2={b.right - 10} y2={b.y - 4} />
			<text class="tname" x={b.right} y={b.y - 8}>{b.name}</text>
			<text class="tmeta" x={b.right} y={b.y + 8}>{b.size}</text>
			<text class="tlat" x={b.right} y={b.y + 22}>{b.latency}</text>
		{/each}
		<text class="axis" x="6" y="10">faster, smaller</text>
		<text class="axis" x="6" y="358">slower, larger</text>
	</svg>
	<figcaption>
		A hit in L1 costs a handful of cycles. A miss that reaches DRAM costs a couple of hundred. The SSD,
		reached on a page fault, is thousands of times slower again. The pyramid is the reason a cache exists:
		almost every access is meant to land near the top.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.8rem;
	}
	.head h3 {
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
		max-width: 40rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.tier {
		stroke: var(--hairline-strong);
		stroke-width: 1.4;
	}
	.tier.t0 {
		fill: color-mix(in oklab, var(--chart-1) 42%, var(--die));
		stroke: var(--chart-1);
	}
	.tier.t1 {
		fill: color-mix(in oklab, var(--chart-1) 20%, var(--die));
		stroke: var(--chart-1);
	}
	.tier.t2 {
		fill: color-mix(in oklab, var(--chart-2) 20%, var(--die));
		stroke: var(--chart-2);
	}
	.tier.t3 {
		fill: color-mix(in oklab, var(--chart-3) 22%, var(--die));
		stroke: var(--chart-3);
	}
	.tier.t4 {
		fill: color-mix(in oklab, var(--chart-5) 24%, var(--die));
		stroke: var(--chart-5);
	}
	.tier.t5 {
		fill: color-mix(in oklab, var(--chart-8) 26%, var(--die));
		stroke: var(--chart-8);
	}
	.leader {
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.tname {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.tmeta {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--steel);
	}
	.tlat {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--copper);
	}
	.axis {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
</style>
