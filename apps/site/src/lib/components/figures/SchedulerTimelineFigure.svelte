<script lang="ts">
	/**
	 * A round-robin schedule on one core, drawn as a Gantt chart. Three tasks take
	 * slices in turn, a timer interrupt ends each slice, and one preemption lands in
	 * the middle of task B's work. The point a latency engineer reads off the
	 * picture: the slice is milliseconds while the work is microseconds.
	 */
	type Slice = { task: string; label: string; x: number; w: number; tone: string };
	const slices: Slice[] = [
		{ task: 'A', label: 'A slice 1', x: 40, w: 110, tone: 'a' },
		{ task: 'B', label: 'B slice 1', x: 150, w: 110, tone: 'b' },
		{ task: 'C', label: 'C slice 1', x: 260, w: 110, tone: 'c' },
		{ task: 'A', label: 'A slice 2', x: 370, w: 110, tone: 'a' },
		{ task: 'B', label: 'B slice 2 (preempted)', x: 480, w: 60, tone: 'b' },
		{ task: 'C', label: 'C runs early', x: 540, w: 60, tone: 'c' },
	];
	const ticks = [40, 150, 260, 370, 480, 540, 600];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The quantum sets the worst-case interruption</h3>
		<p class="lede">One core, round-robin, a fixed time slice, and one preemption that cuts a slice short.</p>
	</div>
	<svg
		viewBox="0 0 660 190"
		role="img"
		aria-label="A Gantt chart of three tasks taking round-robin time slices on one core, with a preemption cutting one slice short"
	>
		<line class="axis" x1="40" y1="120" x2="640" y2="120" />
		{#each ticks as t (t)}
			<line class="tick" x1={t} y1="120" x2={t} y2="126" />
		{/each}
		<text class="axislbl" x="40" y="146">time</text>
		<text class="axislbl" x="560" y="146">next timer tick</text>

		{#each slices as s (s.label)}
			<rect class="slice {s.tone}" x={s.x + 2} y="44" width={s.w - 4} height="40" rx="4" />
			<text class="slabel" x={s.x + s.w / 2} y="68" text-anchor="middle">{s.task}</text>
		{/each}

		<line class="preempt" x1="540" y1="30" x2="540" y2="100" />
		<text class="plabel" x="540" y="24" text-anchor="middle">timer interrupt: switch</text>
		<text class="note" x="40" y="164">a slice is a few milliseconds; the work pinned to this core may be a few microseconds,</text>
		<text class="note" x="40" y="180">so one preemption can cost far more than it interrupts.</text>
	</svg>
	<figcaption>
		Round-robin is fair and cheap, and blind to what it interrupts. The lower the latency you need, the more you want the scheduler out of the picture: pin the thread, give it a core of its own, and keep the timer from taking it.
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
		stroke-width: 1;
	}
	.tick {
		stroke: var(--hairline-strong);
		stroke-width: 1;
	}
	.axislbl {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
	.slice {
		stroke-width: 1.3;
	}
	.slice.a {
		fill: color-mix(in oklab, var(--chart-1) 22%, var(--die));
		stroke: var(--chart-1);
	}
	.slice.b {
		fill: color-mix(in oklab, var(--chart-3) 22%, var(--die));
		stroke: var(--chart-3);
	}
	.slice.c {
		fill: color-mix(in oklab, var(--chart-5) 22%, var(--die));
		stroke: var(--chart-5);
	}
	.slabel {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.preempt {
		stroke: var(--copper);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}
	.plabel {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--copper);
	}
	.note {
		font-family: var(--font-body);
		font-size: 10px;
		fill: var(--steel);
	}
</style>
