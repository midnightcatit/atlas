<script lang="ts">
	/**
	 * A 16-QAM constellation: sixteen symbols laid out in the plane the carrier
	 * offers. The horizontal axis is the in-phase component and the vertical is the
	 * quadrature component, so one symbol carries four bits, two on each axis. The
	 * distance between neighbours is the noise margin, which is why a bigger
	 * constellation at the same power is easier to knock over.
	 */
	const SIZE = 360;
	const C = SIZE / 2;
	const SPAN = 150;
	const LEVELS = [-3, -1, 1, 3];
	const GRAY: Record<number, string> = { [-3]: '00', [-1]: '01', [1]: '11', [3]: '10' };

	function px(v: number): number {
		return C + (v / 3.6) * SPAN;
	}

	const points = LEVELS.flatMap((i) =>
		LEVELS.map((q) => ({
			i,
			q,
			x: px(i),
			y: C - (q / 3.6) * SPAN,
			label: `${GRAY[i]}${GRAY[q]}`,
		})),
	);
</script>

<figure class="qam">
	<div class="head">
		<p class="eyebrow">Constellation</p>
		<h3>Sixteen symbols, four bits each</h3>
		<p class="lede">
			Each dot is a state the carrier can be in for one symbol time. The receiver picks the nearest
			dot to the point it measured, so the gaps between dots are the margin noise has to beat.
		</p>
	</div>

	<svg viewBox="0 0 {SIZE} {SIZE}" role="img" aria-label="16-QAM constellation with in-phase and quadrature axes">
		<line x1="14" y1={C} x2={SIZE - 14} y2={C} stroke="var(--hairline-strong)" />
		<line x1={C} y1="14" x2={C} y2={SIZE - 14} stroke="var(--hairline-strong)" />
		<text x={SIZE - 16} y={C - 8} text-anchor="end" class="axis">in-phase (I)</text>
		<text x={C + 8} y="20" class="axis">quadrature (Q)</text>

		{#each points as p (p.label)}
			<circle cx={p.x} cy={p.y} r="5.5" fill="var(--signal)" />
			<text x={p.x} y={p.y - 11} text-anchor="middle" class="bits">{p.label}</text>
		{/each}
	</svg>

	<figcaption>
		Four times the symbols on one carrier buys four times the bits per symbol, at the cost of a
		smaller gap between them. That trade is the whole story of how a link goes faster: more
		constellation levels, and a cleaner channel to tell them apart.
	</figcaption>
</figure>

<style>
	.qam {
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
		display: block;
		width: 100%;
		max-width: 22rem;
		height: auto;
		margin: 1rem auto 0.4rem;
	}
	.axis {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	.bits {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--ink);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
