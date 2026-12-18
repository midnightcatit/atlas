<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The syscall cost as a ratio. The lab charges a crossing 70 cycles, an entry
	 * and an exit, and a blocking call a switch of 900 on top. A loop that does ten
	 * nanoseconds of work per iteration and calls out once per iteration is many
	 * times slower than the same loop that stays in user space. The point is not
	 * that a call is expensive in absolute terms, it is expensive against the work
	 * it interrupts.
	 */
	const ENTRY = 40;
	const EXIT = 30;
	const SWITCH = 900;
	const CROSSING = ENTRY + EXIT; // 70 cycles
	const ITERATIONS = 1000;

	const inputs = [
		{ id: 'work', label: 'work per iteration', min: 1, max: 100, step: 1, value: 10, unit: 'cycles' },
		{
			id: 'calls',
			label: 'syscalls per 1000 iterations',
			min: 0,
			max: 2000,
			step: 100,
			value: 1000,
		},
	];

	function readout(values: Record<string, number>) {
		const work = values.work ?? 1;
		const calls = values.calls ?? 0;
		const loop = ITERATIONS * work;
		const syscall = calls * CROSSING;
		const total = loop + syscall;
		return [
			{ label: 'loop only', value: `${loop.toLocaleString()} cyc` },
			{ label: 'with crossings', value: `${total.toLocaleString()} cyc` },
			{ label: 'slowdown', value: `${(total / loop).toFixed(1)}x` },
		];
	}

	// Geometry for the two bars the canvas draws: loop alone, then loop plus calls.
	const W = 520;
	const H = 96;
	const PADL = 96;
	const PADR = 16;
	const BAR = 22;
	const rowY = (row: number) => 20 + row * 38;
	const barW = (cycles: number, max: number) => ((W - PADL - PADR) * cycles) / Math.max(1, max);

	function segments(values: Record<string, number>) {
		const work = values.work ?? 1;
		const calls = values.calls ?? 0;
		const loop = ITERATIONS * work;
		const syscall = calls * CROSSING;
		return { loop, syscall, total: loop + syscall };
	}
</script>

<figure class="chart">
	<div class="chart-head">
		<p class="eyebrow">Interactive</p>
		<h3>A syscall is cheap until you measure it against the work</h3>
		<p class="lede">
			Set the work in a loop iteration and how often the loop crosses into the kernel. A crossing is
			70 cycles, an entry and an exit, so the loop that calls out is the same work plus the doors it
			opens.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const s = segments(values)}
			{@const max = Math.max(1, s.total)}
			<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Loop work alone against the same loop with syscall crossings added">
				<text class="bar-label" x={PADL - 8} y={rowY(0) + BAR / 2 + 4} text-anchor="end">loop only</text>
				<rect x={PADL} y={rowY(0)} width={barW(s.loop, max)} height={BAR} rx="3" fill="var(--chart-4)" />

				<text class="bar-label" x={PADL - 8} y={rowY(1) + BAR / 2 + 4} text-anchor="end">with crossings</text>
				<rect x={PADL} y={rowY(1)} width={barW(s.loop, max)} height={BAR} rx="3" fill="var(--chart-4)" />
				<rect
					x={PADL + barW(s.loop, max)}
					y={rowY(1)}
					width={barW(s.syscall, max)}
					height={BAR}
					rx="3"
					fill="var(--copper)"
				/>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		The green bar is the loop's own work, 1000 iterations at the work per iteration. The copper bar is
		what the crossings add, at 70 cycles each. One call per iteration turns a loop of ten-cycle
		iterations into one that spends most of its time entering and leaving the kernel. A blocking call
		would add a switch of 900 cycles on top, which is why the discipline of avoiding the boundary, the
		subject of module 19, exists.
	</figcaption>
</figure>

<style>
	.chart {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.bar-label {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
