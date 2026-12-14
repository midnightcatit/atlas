<script lang="ts">
	/**
	 * The shared responsibility model as three bars. The provider's half grows as the
	 * service gets more managed, and yours shrinks but never reaches zero: on every
	 * model you still own the code, the data, the identity rules, and the
	 * configuration. The dashed line is the boundary that moves.
	 */
	const W = 620;
	const H = 340;
	const top = 70;
	const bottom = 300;
	const barH = bottom - top;

	const models = [
		{ x: 120, label: 'IaaS', sub: 'raw VM', provider: 0.34 },
		{ x: 300, label: 'PaaS', sub: 'managed runtime', provider: 0.62 },
		{ x: 480, label: 'SaaS', sub: 'finished app', provider: 0.86 },
	];
	const barW = 120;
</script>

<figure class="diagram">
	<div class="chart-head">
		<p class="eyebrow">Diagram</p>
		<h3>Where the responsibility line falls</h3>
		<p class="lede">
			The provider's half grows with how managed the service is. Yours shrinks, and never disappears.
		</p>
	</div>

	<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Responsibility split across IaaS, PaaS and SaaS">
		{#each models as m (m.label)}
			{@const providerTop = bottom - barH * m.provider}
			<rect x={m.x} y={top} width={barW} height={barH} rx="6" fill="var(--sunken)" />
			<rect
				x={m.x}
				y={providerTop}
				width={barW}
				height={bottom - providerTop}
				rx="6"
				fill="var(--chart-1)"
				opacity="0.9"
			/>
			<rect
				x={m.x}
				y={top}
				width={barW}
				height={providerTop - top}
				rx="6"
				fill="var(--copper)"
				opacity="0.85"
			/>
			<line
				x1={m.x - 10}
				y1={providerTop}
				x2={m.x + barW + 10}
				y2={providerTop}
				stroke="var(--ink)"
				stroke-width="1.5"
				stroke-dasharray="5 4"
			/>
			<text x={m.x + barW / 2} y={bottom + 22} text-anchor="middle" class="model">{m.label}</text>
			<text x={m.x + barW / 2} y={bottom + 38} text-anchor="middle" class="sub">{m.sub}</text>
		{/each}

		<text x="60" y={top + 18} class="side" text-anchor="start">you manage</text>
		<text x="60" y={bottom - 6} class="side" text-anchor="start">provider manages</text>
	</svg>

	<div class="legend">
		<span><i style="background: var(--copper)"></i>your half</span>
		<span><i style="background: var(--chart-1)"></i>provider's half</span>
	</div>

	<figcaption>
		On a raw virtual machine you patch the operating system and the runtime. On a managed platform
		the provider runs those, and you still own the application, the data, and the access rules. On a
		finished SaaS product you configure it, and you still own who can reach it and what data you put
		in. The breach that makes the news is almost always a piece of work assumed to be on the other
		side of the dashed line.
	</figcaption>
</figure>

<style>
	.diagram {
		margin: 1.8rem 0;
	}
	.chart-head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.8rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.model {
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink);
	}
	.sub {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	.side {
		font-family: var(--font-data);
		font-size: 10px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		fill: var(--steel);
	}
	.legend {
		display: flex;
		gap: 1rem;
		margin-top: 0.5rem;
		font-size: 0.8rem;
		color: var(--steel);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.legend i {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 3px;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
