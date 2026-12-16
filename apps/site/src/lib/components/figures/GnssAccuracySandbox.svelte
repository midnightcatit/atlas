<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The two numbers that set a fix as a sandbox: the timing error in nanoseconds and
	 * the dilution of precision. A nanosecond of timing error is thirty centimetres of
	 * range, so the range error is the nanoseconds times 0.3 metres, and the position
	 * error is that range error scaled by the geometry. A tight cluster of satellites
	 * multiplies the error; a wide spread keeps it near the floor.
	 */
	const METRES_PER_NS = 0.3;

	const inputs = [
		{ id: 'timing', label: 'timing error', min: 0.1, max: 100, step: 0.1, value: 5, unit: 'ns' },
		{ id: 'dop', label: 'dilution of precision', min: 1, max: 10, step: 0.1, value: 2 },
	];

	function readout(values: Record<string, number>) {
		const timing = values.timing ?? 0;
		const dop = values.dop ?? 1;
		const rangeError = timing * METRES_PER_NS;
		return [
			{ label: 'range error', value: `${rangeError.toFixed(2)} m` },
			{ label: 'position error', value: `${(rangeError * dop).toFixed(2)} m` },
		];
	}

	// Geometry for the sky view the canvas draws: a tighter cluster of satellites at
	// a higher dilution of precision.
	const W = 560;
	const H = 230;
	const cx = W / 2;
	const cy = H - 26;
	const R = H - 66;
	const toXY = (deg: number): [number, number] => {
		const a = (deg * Math.PI) / 180;
		return [cx + R * Math.sin(a), cy - R * Math.cos(a)];
	};
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>A nanosecond is 30 centimetres</h3>
		<p class="lede">
			Set the timing error and the geometry. A nanosecond of timing error is thirty centimetres of
			range, and the position error is that range error times the dilution of precision. Timing sets
			the floor; a tight cluster of satellites scales it up, and a wide spread keeps it near the floor.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const dop = values.dop ?? 1}
			{@const spread = 80 / dop}
			{@const angles = [-spread, -spread / 3, spread / 3, spread]}
			<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Four satellites above a receiver, more tightly clustered at a higher dilution of precision">
				{#each angles as deg (deg)}
					{@const [sx, sy] = toXY(deg)}
					<line x1={cx} y1={cy} x2={sx} y2={sy} stroke="var(--hairline-strong)" stroke-width="1" />
					<circle cx={sx} cy={sy} r="7" fill="var(--chart-2)" />
				{/each}
				<circle cx={cx} cy={cy} r="5" fill="var(--signal)" />
				<text x={cx} y={cy + 20} text-anchor="middle" class="cap">receiver</text>
				<text x={W / 2} y="20" text-anchor="middle" class="cap">sky view</text>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		The position falls out of the clock solution, so the timing error and the geometry are the whole
		budget. The satellite clocks are stable enough that they are not the problem; the receiver's own
		clock, the atmosphere, and reflections off buildings are. The dilution of precision is the receiver
		telling you how much the spread of the satellites will magnify whatever timing error is left.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		max-width: 30rem;
		height: auto;
		margin: 0 auto;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
