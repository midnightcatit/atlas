<script lang="ts">
	/**
	 * The coupling and cohesion plane. Coupling runs up the vertical axis, cohesion
	 * along the horizontal, so the top right is low coupling and high cohesion,
	 * which is the aim, and the four corners name the usual failures.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Loose coupling, tight cohesion</h3>
		<p class="lede">Every design sits somewhere on this plane. The target is the low coupling and high cohesion corner.</p>
	</div>
	<svg
		viewBox="0 0 640 340"
		role="img"
		aria-label="A two by two plane of coupling and cohesion, with the low coupling and high cohesion corner marked as the target and the other corners naming common failures"
	>
		<line class="axis" x1="80" y1="300" x2="600" y2="300" marker-end="url(#m2m-arrow-cc)" />
		<line class="axis" x1="80" y1="300" x2="80" y2="30" marker-end="url(#m2m-arrow-cc)" />
		<text class="axlbl" x="600" y="322" text-anchor="end">cohesion (low to high)</text>
		<text class="axlbl" x="16" y="30" transform="rotate(-90 16 30)">coupling (low to high)</text>

		<rect class="quad target" x="340" y="40" width="250" height="120" rx="8" />
		<rect class="quad" x="90" y="40" width="250" height="120" rx="8" />
		<rect class="quad" x="90" y="170" width="250" height="120" rx="8" />
		<rect class="quad bad" x="340" y="170" width="250" height="120" rx="8" />

		<text class="qlabel good" x="465" y="86" text-anchor="middle">the target</text>
		<text class="qsub" x="465" y="106" text-anchor="middle">layered modules, narrow interfaces</text>
		<text class="qlabel" x="215" y="86" text-anchor="middle">tightly bound</text>
		<text class="qsub" x="215" y="106" text-anchor="middle">a god object that does everything</text>
		<text class="qlabel" x="215" y="216" text-anchor="middle">scattered</text>
		<text class="qsub" x="215" y="236" text-anchor="middle">a utilities grab bag</text>
		<text class="qlabel bad" x="465" y="216" text-anchor="middle">tangled</text>
		<text class="qsub" x="465" y="236" text-anchor="middle">a dependency cycle</text>

		<defs>
			<marker id="m2m-arrow-cc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--steel)" />
			</marker>
		</defs>
	</svg>
	<figcaption>
		The two axes usually move together: a module that does one job well has little to expose, so cohesion brings coupling down with it. The hard corner is the bottom right, where everything depends on everything and nothing belongs together, and it is the corner a tangled codebase drifts into.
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
		max-width: 42rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.axis {
		stroke: var(--steel);
		stroke-width: 1.4;
	}
	.axlbl {
		font-family: var(--font-data);
		font-size: 9.5px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		fill: var(--steel);
	}
	.quad {
		fill: color-mix(in oklab, var(--steel) 6%, var(--die));
		stroke: var(--hairline);
		stroke-width: 1;
	}
	.quad.target {
		fill: color-mix(in oklab, var(--chart-4) 14%, var(--die));
		stroke: var(--chart-4);
	}
	.quad.bad {
		fill: color-mix(in oklab, var(--copper) 14%, var(--die));
		stroke: var(--copper);
	}
	.qlabel {
		font-family: var(--font-display);
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.qlabel.good {
		fill: var(--chart-4);
	}
	.qlabel.bad {
		fill: var(--copper);
	}
	.qsub {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
</style>
