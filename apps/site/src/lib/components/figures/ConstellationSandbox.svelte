<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The constellation as a sandbox: raise the bits per symbol and watch the points
	 * multiply and the gap between them shrink. Each extra bit doubles the number of
	 * symbols and halves the minimum distance, which is the margin noise has to beat.
	 * The counts are the standard ones: sixteen points carry four bits, sixty four
	 * carry six, two hundred and fifty six carry eight.
	 */
	const inputs = [{ id: 'bits', label: 'bits per symbol', min: 1, max: 8, step: 1, value: 4 }];

	function readout(values: Record<string, number>) {
		const bits = Math.round(values.bits ?? 1);
		const order = 1 << bits;
		// Minimum distance for a square M-QAM at unit average power, sqrt(6 / (M - 1)).
		const spacing = order > 1 ? Math.sqrt(6 / (order - 1)) : 1;
		return [
			{ label: 'constellation', value: `${order}-QAM` },
			{ label: 'states', value: `${order}` },
			{ label: 'minimum spacing', value: spacing.toFixed(2) },
		];
	}

	// Draw the square constellation grid: points at the odd integers.
	const W = 260;
	const H = 260;
	const PAD = 26;
	const plotW = W - 2 * PAD;
	const plotH = H - 2 * PAD;
	const sx = (i: number, m: number) => PAD + ((i + 0.5) / m) * plotW;
	const sy = (j: number, m: number) => PAD + ((j + 0.5) / m) * plotH;
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>More points, less margin</h3>
		<p class="lede">
			Raise the bits per symbol. Each extra bit doubles the number of symbols and halves the gap
			between the dots, and that gap is the margin noise has to beat. A denser constellation carries
			more bits in the same symbol time and needs a cleaner channel to stay readable.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const bits = Math.max(1, Math.round(values.bits ?? 1))}
			{@const order = 1 << bits}
			{@const m = Math.round(Math.sqrt(order))}
			{@const points = Array.from({ length: m }, (_, j) => j).flatMap((j, jj) =>
				Array.from({ length: m }, (_, i) => [i, jj] as [number, number]),
			)}
			<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A ${order}-QAM constellation of ${order} symbols`}>
				<rect x={PAD} y={PAD} width={plotW} height={plotH} rx="4" fill="var(--sunken)" stroke="var(--hairline)" />
				{#each points as [i, jj] ([i, jj])}
					<circle cx={sx(i, m)} cy={sy(jj, m)} r={Math.max(1.6, 52 / m)} fill="var(--signal)" />
				{/each}
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		The idea is the trade that runs through the whole track. A link at a good signal to noise ratio can
		push a dense constellation and a high rate, and a link at a poor one falls back to a sparse
		constellation to stay connected. The points get closer, so the same noise is more likely to move one
		symbol onto its neighbour.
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
		max-width: 22rem;
		height: auto;
		margin: 0 auto;
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
