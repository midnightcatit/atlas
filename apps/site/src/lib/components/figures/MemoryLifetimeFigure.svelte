<script lang="ts">
	/**
	 * Two lifetimes side by side. The stack is push and pop: a frame is live between
	 * its call and its return, and the pointer arithmetic comes free. The heap is
	 * alloc and free, with the block live in between, and the classic bugs are gaps
	 * in the interval: a block freed while a pointer still points at it, and a block
	 * never freed at all.
	 */
	type Bar = { label: string; x: number; w: number; tone: string };
	const stack: Bar[] = [
		{ label: 'main', x: 40, w: 180, tone: 's' },
		{ label: 'parse', x: 120, w: 180, tone: 's' },
		{ label: 'read', x: 200, w: 120, tone: 's' },
		{ label: 'main', x: 320, w: 120, tone: 's' },
	];
	const heap: Bar[] = [
		{ label: 'block A', x: 150, w: 130, tone: 'h' },
		{ label: 'block B (leaked)', x: 330, w: 190, tone: 'leak' },
	];
	const marks = [
		{ t: 250, label: 'free(A)', dy: 0 },
		{ t: 360, label: 'use A after free', dy: 15 },
		{ t: 540, label: 'program exits', dy: 0 },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Two regions, two lifetimes, two kinds of bug</h3>
		<p class="lede">Stack frames come and go with calls. Heap blocks live from alloc to free, and a missed free or an early use is the whole taxonomy.</p>
	</div>
	<svg
		viewBox="0 0 680 260"
		role="img"
		aria-label="A timeline of stack frames pushed and popped with calls, and heap blocks allocated, freed, leaked, and used after free"
	>
		<text class="row" x="20" y="52">stack</text>
		<text class="row" x="20" y="150">heap</text>
		<line class="axis" x1="40" y1="200" x2="640" y2="200" />
		{#each marks as m (m.label)}
			<line class="mark" x1={40 + m.t} y1="200" x2={40 + m.t} y2="206" />
			<text class="marklbl" x={40 + m.t} y={222 + m.dy} text-anchor="middle">{m.label}</text>
		{/each}

		{#each stack as b (b.label + b.x)}
			<rect class="bar {b.tone}" x={40 + b.x} y="34" width={b.w} height="30" rx="4" />
			<text class="blabel" x={40 + b.x + 8} y="53">{b.label}</text>
		{/each}

		{#each heap as b (b.label)}
			<rect class="bar {b.tone}" x={40 + b.x} y="132" width={b.w} height="30" rx="4" />
			<text class="blabel" x={40 + b.x + 8} y="151">{b.label}</text>
		{/each}
		<line class="dangling" x1={40 + 330} y1="120" x2={40 + 330} y2="132" />
		<text class="dang" x={40 + 335} y="118">pointer still points here</text>
	</svg>
	<figcaption>
		The stack is automatic and bounded; the heap is manual and flexible. Reading or writing a heap block after its free is use-after-free, and never freeing it is a leak. C gives no signal for either; Rust makes both a compile error or an explicit choice.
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
	.row {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.bar {
		stroke-width: 1.3;
	}
	.bar.s {
		fill: color-mix(in oklab, var(--chart-2) 20%, var(--die));
		stroke: var(--chart-2);
	}
	.bar.h {
		fill: color-mix(in oklab, var(--chart-1) 20%, var(--die));
		stroke: var(--chart-1);
	}
	.bar.leak {
		fill: color-mix(in oklab, var(--copper) 18%, var(--die));
		stroke: var(--copper);
		stroke-dasharray: 5 3;
	}
	.blabel {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.axis {
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.mark {
		stroke: var(--steel);
		stroke-width: 1;
	}
	.marklbl {
		font-family: var(--font-data);
		font-size: 9px;
		fill: var(--steel);
	}
	.dangling {
		stroke: var(--copper);
		stroke-width: 1.4;
	}
	.dang {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--copper);
	}
</style>
