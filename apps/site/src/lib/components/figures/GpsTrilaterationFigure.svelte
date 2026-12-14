<script lang="ts">
	/**
	 * Trilateration in two dimensions, which is the same idea as three in space. Each
	 * satellite gives a circle of possible positions at its measured range. With
	 * perfect clocks the circles meet at one point. With an unknown clock bias every
	 * radius grows by the same amount, so they miss, and the receiver finds the point
	 * and the bias that fit them best. Here each circle is drawn through the true fix,
	 * which is what a perfect measurement would give.
	 */
	const fix = { x: 250, y: 190 };
	const satellites = [
		{ x: 90, y: 60, label: 'S1' },
		{ x: 420, y: 80, label: 'S2' },
		{ x: 150, y: 360, label: 'S3' },
		{ x: 400, y: 350, label: 'S4' },
	];
	const circles = satellites.map((s) => ({
		...s,
		r: Math.hypot(s.x - fix.x, s.y - fix.y),
	}));
</script>

<figure class="tri">
	<div class="head">
		<p class="eyebrow">Geometry</p>
		<h3>Four circles, one point</h3>
		<p class="lede">
			Each satellite puts the receiver on a circle at the measured range. Three would pin a point
			if the clock were perfect; the fourth soaks up the clock offset and the geometry.
		</p>
	</div>

	<svg viewBox="0 0 500 430" role="img" aria-label="Four circles from four satellites meeting at the receiver fix">
		{#each circles as c (c.label)}
			<circle cx={c.x} cy={c.y} r={c.r} fill="none" stroke="var(--chart-6)" stroke-width="1.2" opacity="0.7" />
			<circle cx={c.x} cy={c.y} r="5" fill="var(--signal)" />
			<text x={c.x + 8} y={c.y - 6} class="cap">{c.label}</text>
		{/each}
		<circle cx={fix.x} cy={fix.y} r="6" fill="var(--chart-2)" />
		<text x={fix.x + 10} y={fix.y + 4} class="cap">your fix</text>
		<text x="20" y="406" class="cap">
			An unknown clock bias adds the same extra distance to every circle,
		</text>
		<text x="20" y="422" class="cap">which is the fourth unknown.</text>
	</svg>

	<figcaption>
		In space the circles are spheres, and the same picture holds. The reason a fix can be poor
		even with four strong signals is geometry: satellites clustered together make shallow
		intersections, and a shallow intersection turns a small timing error into a large position
		error. That sensitivity is the dilution of precision the receiver reports beside the position.
	</figcaption>
</figure>

<style>
	.tri {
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
		max-width: 28rem;
		height: auto;
		margin: 0.7rem auto 0.2rem;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
