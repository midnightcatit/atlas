<script lang="ts">
	/**
	 * Where the time goes on a host to accelerator round trip, drawn as a timeline.
	 * The message arrives, the host reads it and prepares a launch, the launch
	 * crosses the bus, the device computes, and the result comes back. The shaded
	 * launch and crossing dominate, which is why per-message work on an accelerator
	 * is usually a losing trade and batched work is not.
	 */
	const y = 74;
	const seg = [
		{ x: 30, w: 40, label: 'arrive', tone: 'read' },
		{ x: 70, w: 70, label: 'host read + prep', tone: 'read' },
		{ x: 140, w: 150, label: 'launch + cross bus', tone: 'launch' },
		{ x: 290, w: 90, label: 'compute', tone: 'work' },
		{ x: 380, w: 150, label: 'result back', tone: 'launch' },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The crossing dominates the compute</h3>
		<p class="lede">A per-message host to accelerator round trip; the launch and the bus crossing are the shaded parts.</p>
	</div>
	<svg
		viewBox="0 0 560 140"
		role="img"
		aria-label="A timeline of a host to accelerator round trip: arrival, host preparation, launch across the bus, device compute, and the result returned, with the launch and crossing shaded as the largest part"
	>
		{#each seg as s (s.label)}
			<rect class={s.tone} x={s.x} y={y - 18} width={s.w} height="36" rx="3" />
			<text class="lbl" x={s.x + s.w / 2} y={y + 4} text-anchor="middle">{s.label}</text>
		{/each}
		<line class="axis" x1="30" y1={y + 30} x2="530" y2={y + 30} />
		<text class="note" x="30" y="120">launch and bus crossing cost microseconds;</text>
		<text class="note" x="30" y="134">the compute on the far side is often the small part.</text>
	</svg>
	<figcaption>
		The device may be very fast and the round trip still slow, because the launch and the bus crossing sit between the host and the work. Keep the data on the device that already has it, and the crossing disappears from the critical path.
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
		margin: 0.4rem 0 0;
	}
	rect.read {
		fill: color-mix(in oklab, var(--chart-2) 22%, var(--die));
		stroke: var(--chart-2);
	}
	rect.launch {
		fill: color-mix(in oklab, var(--copper) 26%, var(--die));
		stroke: var(--copper);
	}
	rect.work {
		fill: color-mix(in oklab, var(--chart-4) 24%, var(--die));
		stroke: var(--chart-4);
	}
	.lbl {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.axis {
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.note {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
