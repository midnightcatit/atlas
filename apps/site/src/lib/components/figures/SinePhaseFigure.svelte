<script lang="ts">
	/**
	 * A carrier is a sine, and a sine has three knobs: amplitude, frequency, and
	 * phase. This draws the same carrier with different settings. The top row shifts
	 * the phase while the amplitude and frequency stay put, which is what phase
	 * modulation changes. The bottom row changes the amplitude, which is what
	 * amplitude modulation changes. The paths are computed, not hand placed, so the
	 * shape is the math.
	 */
	const W = 720;
	const ROW = 118;
	const PAD = 26;

	function path(cycles: number, phase: number, amp: number, y0: number): string {
		const pts: string[] = [];
		for (let i = 0; i <= 240; i++) {
			const t = i / 240;
			const x = PAD + t * (W - 2 * PAD);
			const y = y0 + amp * Math.sin(2 * Math.PI * (cycles * t + phase));
			pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
		}
		return pts.join(' ');
	}

	const top = [
		{ label: '0 deg', color: 'var(--signal)', d: path(2, 0, 40, 88) },
		{ label: '90 deg', color: 'var(--copper)', d: path(2, 0.25, 40, 88) },
		{ label: '180 deg', color: 'var(--clock)', d: path(2, 0.5, 40, 88) },
	];
	const bottom = [
		{ label: 'full amplitude', color: 'var(--signal)', d: path(2, 0, 40, 70 + ROW) },
		{ label: 'half amplitude', color: 'var(--chart-6)', d: path(2, 0, 20, 70 + ROW) },
	];
</script>

<figure class="wave">
	<div class="head">
		<p class="eyebrow">Signal</p>
		<h3>A carrier has three knobs</h3>
		<p class="lede">
			Amplitude, frequency, and phase. Every digital scheme is a way of moving one or more of them
			at the baud rate, and the receiver's job is to read the value back through the noise.
		</p>
	</div>

	<svg viewBox="0 0 {W} 260" role="img" aria-label="Sine waves with different phase and amplitude">
		<line x1={PAD} y1="88" x2={W - PAD} y2="88" stroke="var(--hairline)" />
		{#each top as s (s.label)}
			<path d={s.d} fill="none" stroke={s.color} stroke-width="2" />
		{/each}
		<text x={PAD} y="18" class="cap">phase shifts the wave left or right, the shape is the same</text>
		{#each top as s, i (s.label)}
			<text x={W - PAD} y={12 + i * 15} text-anchor="end" class="key" fill={s.color}>{s.label}</text>
		{/each}

		<line x1={PAD} y1={70 + ROW} x2={W - PAD} y2={70 + ROW} stroke="var(--hairline)" />
		{#each bottom as s (s.label)}
			<path d={s.d} fill="none" stroke={s.color} stroke-width="2" />
		{/each}
		<text x={PAD} y={138} class="cap">amplitude changes the height of the same wave</text>
		{#each bottom as s, i (s.label)}
			<text x={W - PAD} y={150 + i * 15} text-anchor="end" class="key" fill={s.color}>{s.label}</text>
		{/each}
	</svg>

	<figcaption>
		Phase and amplitude are independent, so one carrier can carry two numbers at once, one on each of
		its two quadrature components. That trick, quadrature, is why the constellation in the next figure
		is a plane and not a line.
	</figcaption>
</figure>

<style>
	.wave {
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
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		width: 100%;
		height: auto;
		margin-top: 0.7rem;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	.key {
		font-family: var(--font-data);
		font-size: 11px;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
