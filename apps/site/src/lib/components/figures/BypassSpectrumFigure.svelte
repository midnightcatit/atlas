<script lang="ts">
	/**
	 * The bypass spectrum, drawn as a line from full kernel control on the left to
	 * full application or hardware control on the right, with the five approaches
	 * placed along it. Under each is what the kernel still owns, which is what you
	 * give up as you move right.
	 */
	type Point = { x: number; name: string; sub: string; tone: string };
	const points: Point[] = [
		{ x: 70, name: 'socket', sub: 'kernel owns all', tone: 'p1' },
		{ x: 205, name: 'io_uring', sub: 'kernel, batched', tone: 'p2' },
		{ x: 340, name: 'AF_XDP', sub: 'kernel driver, user ring', tone: 'p3' },
		{ x: 470, name: 'DPDK', sub: 'user-space driver', tone: 'p4' },
		{ x: 590, name: 'RDMA', sub: 'card moves the data', tone: 'p5' },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>One line, five trades of safety for control</h3>
		<p class="lede">From the kernel doing everything to the application or the card doing everything.</p>
	</div>
	<svg
		viewBox="0 0 660 210"
		role="img"
		aria-label="A spectrum from plain socket to RDMA, with io_uring, AF_XDP and DPDK in between, showing less kernel control and less per-message cost to the right"
	>
		<line class="axis" x1="40" y1="120" x2="640" y2="120" />
		<text class="axislbl" x="40" y="150">kernel owns the path</text>
		<text class="axislbl" x="640" y="150" text-anchor="end">application or card owns the path</text>
		<text class="axislbl" x="40" y="166">safe, general, slower per message</text>
		<text class="axislbl" x="640" y="166" text-anchor="end">control, speed, you own the protocol</text>

		{#each points as p (p.name)}
			<circle class="dot {p.tone}" cx={p.x} cy="120" r="8" />
			<text class="pname" x={p.x} y="98" text-anchor="middle">{p.name}</text>
			<text class="psub" x={p.x} y="192" text-anchor="middle">{p.sub}</text>
		{/each}
	</svg>
	<figcaption>
		Nothing here is a binary. io_uring and AF_XDP keep the kernel's device driver and move only the expensive software aside; DPDK takes the whole device; RDMA takes the CPU out entirely. Choose the leftmost point that meets the budget, because every step right is work the kernel used to do for you.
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
	.axis {
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.axislbl {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
	.dot {
		stroke: var(--die);
		stroke-width: 2;
	}
	.dot.p1 {
		fill: var(--chart-1);
	}
	.dot.p2 {
		fill: var(--chart-2);
	}
	.dot.p3 {
		fill: var(--chart-4);
	}
	.dot.p4 {
		fill: var(--chart-5);
	}
	.dot.p5 {
		fill: var(--clock);
	}
	.pname {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.psub {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
</style>
