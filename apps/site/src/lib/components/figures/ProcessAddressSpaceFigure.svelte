<script lang="ts">
	/**
	 * Two processes, each with its own address space. The kernel is mapped in both
	 * but reachable only in kernel mode, and the two user spaces share nothing. The
	 * figure shows the one reason isolation works: process B cannot name a byte of
	 * process A, because the address does not exist in B's page table.
	 */
	type Region = { name: string; bytes: string; h: number; tone: string };
	const regions: Region[] = [
		{ name: 'stack', bytes: 'grows down', h: 34, tone: 'r-stack' },
		{ name: 'heap', bytes: 'grows up', h: 34, tone: 'r-heap' },
		{ name: '.data / .bss', bytes: 'statics', h: 26, tone: 'r-data' },
		{ name: '.text', bytes: 'code', h: 26, tone: 'r-text' },
	];

	function stack(regions: Region[], x: number, yTop: number, w: number) {
		let y = yTop;
		return regions.map((r) => {
			const rect = { ...r, x, y, w };
			y += r.h + 6;
			return rect;
		});
	}

	const a = stack(regions, 40, 70, 170);
	const b = stack(regions, 330, 70, 170);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Two processes, one kernel, no shared bytes</h3>
		<p class="lede">Each process owns a private user space. The kernel is mapped in both and gated by the privilege bit.</p>
	</div>
	<svg
		viewBox="0 0 560 300"
		role="img"
		aria-label="Two process address spaces side by side, each with kernel, stack, heap, data and text regions, separated and private"
	>
		<rect class="kernel" x="20" y="30" width="520" height="30" rx="5" />
		<text class="klabel" x="280" y="50" text-anchor="middle">kernel (mapped in every process, kernel mode only)</text>

		<rect class="box" x="30" y="70" width="190" height="212" rx="6" />
		<rect class="box" x="320" y="70" width="190" height="212" rx="6" />
		<text class="pid" x="125" y="90" text-anchor="middle">process A</text>
		<text class="pid" x="415" y="90" text-anchor="middle">process B</text>

		{#each a as r (r.name)}
			<rect class="region {r.tone}" x={r.x} y={r.y} width={r.w} height={r.h} rx="4" />
			<text class="rname" x={r.x + 10} y={r.y + r.h / 2 + 4}>{r.name}</text>
			<text class="rbytes" x={r.x + r.w - 10} y={r.y + r.h / 2 + 4} text-anchor="end">{r.bytes}</text>
		{/each}
		{#each b as r (r.name)}
			<rect class="region {r.tone}" x={r.x} y={r.y} width={r.w} height={r.h} rx="4" />
			<text class="rname" x={r.x + 10} y={r.y + r.h / 2 + 4}>{r.name}</text>
			<text class="rbytes" x={r.x + r.w - 10} y={r.y + r.h / 2 + 4} text-anchor="end">{r.bytes}</text>
		{/each}

		<line class="barrier" x1="280" y1="24" x2="280" y2="292" />
		<text class="note" x="280" y="20" text-anchor="middle">no address here points across</text>
	</svg>
	<figcaption>
		The stack grows down from the top, the heap up from the data, and code and statics sit at the bottom. A pointer
		valid in A is not a pointer to anything in B, because B's page table has no entry for that address. That is the
		whole of process isolation.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.9rem 1.1rem 0.7rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 44rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.kernel {
		fill: color-mix(in oklab, var(--chart-8) 18%, var(--die));
		stroke: var(--chart-8);
		stroke-width: 1.4;
	}
	.klabel {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.box {
		fill: none;
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}
	.pid {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.region {
		stroke-width: 1.2;
	}
	.r-stack {
		fill: color-mix(in oklab, var(--chart-3) 16%, var(--die));
		stroke: var(--chart-3);
	}
	.r-heap {
		fill: color-mix(in oklab, var(--chart-5) 16%, var(--die));
		stroke: var(--chart-5);
	}
	.r-data {
		fill: color-mix(in oklab, var(--chart-2) 14%, var(--die));
		stroke: var(--chart-2);
	}
	.r-text {
		fill: color-mix(in oklab, var(--chart-1) 14%, var(--die));
		stroke: var(--chart-1);
	}
	.rname {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.rbytes {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
	.barrier {
		stroke: var(--copper);
		stroke-width: 1.4;
		stroke-dasharray: 6 5;
	}
	.note {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--copper);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
</style>
