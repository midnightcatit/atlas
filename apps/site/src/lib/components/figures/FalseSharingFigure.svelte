<script lang="ts">
	/**
	 * False sharing, drawn as two layouts. On the left, two counters two threads write
	 * sit on one 64-byte cache line, so every store forces the other core's copy out
	 * and the line bounces between them. On the right, the counters are padded onto
	 * separate lines and each core owns its own, so there is nothing to share.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Two threads, one line, zero reason for them to interact</h3>
		<p class="lede">Independent variables on a shared cache line serialize through the coherence protocol.</p>
	</div>
	<svg
		viewBox="0 0 660 300"
		role="img"
		aria-label="Two counters sharing one cache line bounce it between two cores, while the same counters padded onto separate lines let each core keep its own"
	>
		<text class="panel" x="30" y="30">shared line (slow)</text>
		<rect class="line" x="30" y="44" width="240" height="44" rx="5" />
		<rect class="var hot" x="42" y="54" width="90" height="24" rx="4" />
		<text class="vtxt" x="87" y="70" text-anchor="middle">count A</text>
		<rect class="var hot" x="168" y="54" width="90" height="24" rx="4" />
		<text class="vtxt" x="213" y="70" text-anchor="middle">count B</text>
		<text class="linecap" x="150" y="102" text-anchor="middle">64-byte cache line</text>

		<text class="core" x="60" y="128">core 0</text>
		<text class="core" x="240" y="128">core 1</text>
		<line class="bounce" x1="70" y1="138" x2="250" y2="160" marker-end="url(#m2m-arrow-fs)" />
		<line class="bounce" x1="250" y1="160" x2="70" y2="182" marker-end="url(#m2m-arrow-fs)" />
		<text class="bouncelbl" x="160" y="200" text-anchor="middle">the line ping-pongs on every store</text>

		<text class="panel" x="360" y="30">padded (fast)</text>
		<rect class="line own" x="360" y="44" width="110" height="44" rx="5" />
		<rect class="var cool" x="372" y="54" width="86" height="24" rx="4" />
		<text class="vtxt" x="415" y="70" text-anchor="middle">count A</text>
		<rect class="line own" x="490" y="44" width="110" height="44" rx="5" />
		<rect class="var cool" x="502" y="54" width="86" height="24" rx="4" />
		<text class="vtxt" x="545" y="70" text-anchor="middle">count B</text>

		<text class="core" x="390" y="128">core 0</text>
		<text class="core" x="560" y="128">core 1</text>
		<line class="quiet" x1="415" y1="138" x2="415" y2="160" />
		<line class="quiet" x1="545" y1="138" x2="545" y2="160" />
		<text class="quietlbl" x="480" y="200" text-anchor="middle">each core keeps its own line, no traffic</text>

		<defs>
			<marker id="m2m-arrow-fs" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--copper)" />
			</marker>
		</defs>
	</svg>
	<figcaption>
		The two variables are logically independent, so a programmer sees no bug and the test passes. The hardware sees one line and serializes. Padding the variables apart to separate cache lines removes the coherence traffic, and a hot counter shared by two threads can become several times faster for the cost of a few bytes.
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
	.panel {
		font-family: var(--font-display);
		font-size: 11.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.line {
		fill: color-mix(in oklab, var(--copper) 10%, var(--die));
		stroke: var(--copper);
		stroke-width: 1.4;
		stroke-dasharray: 5 3;
	}
	.line.own {
		fill: color-mix(in oklab, var(--chart-1) 10%, var(--die));
		stroke: var(--chart-1);
		stroke-dasharray: none;
	}
	.var {
		stroke-width: 1.3;
	}
	.var.hot {
		fill: color-mix(in oklab, var(--copper) 22%, var(--die));
		stroke: var(--copper);
	}
	.var.cool {
		fill: color-mix(in oklab, var(--chart-1) 20%, var(--die));
		stroke: var(--chart-1);
	}
	.vtxt {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.linecap {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
	.core {
		font-family: var(--font-display);
		font-size: 11.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.bounce {
		stroke: var(--copper);
		stroke-width: 1.6;
	}
	.bouncelbl {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--copper);
	}
	.quiet {
		stroke: var(--chart-1);
		stroke-width: 1.6;
	}
	.quietlbl {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--chart-1);
	}
</style>
