<script lang="ts">
	/**
	 * The test pyramid. Many fast unit tests at the base, fewer integration tests
	 * above them, and a few end-to-end tests at the top. The widths are the counts
	 * a healthy suite tends toward, not a strict rule.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Many small tests, few big ones</h3>
		<p class="lede">The count follows the cost and the failure signal: unit tests are cheap and precise, end-to-end tests are slow and broad.</p>
	</div>
	<svg
		viewBox="0 0 640 320"
		role="img"
		aria-label="A test pyramid with many unit tests at the base, fewer integration tests above, and a few end-to-end tests at the top"
	>
		<polygon class="band" points="320,30 610,290 30,290" />
		<polygon class="band mid" points="320,30 470,190 170,190" />
		<polygon class="band top" points="320,30 395,110 245,110" />

		<text class="tier" x="320" y="86" text-anchor="middle">end to end</text>
		<text class="sub" x="320" y="102" text-anchor="middle">few, slow, convincing</text>

		<text class="tier" x="320" y="158" text-anchor="middle">integration</text>
		<text class="sub" x="320" y="174" text-anchor="middle">some, real dependencies</text>

		<text class="tier" x="320" y="238" text-anchor="middle">unit</text>
		<text class="sub" x="320" y="254" text-anchor="middle">many, fast, precise about what broke</text>
	</svg>
	<figcaption>
		The shape is the point. A suite that is mostly end-to-end tests is slow and tells you little when it fails, and a suite with only unit tests misses the wiring. Most of the evidence lives in the fast base, and the few broad tests catch the mistakes the unit tests cannot see.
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
		max-width: 40rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.band {
		fill: color-mix(in oklab, var(--chart-1) 10%, var(--die));
		stroke: var(--chart-1);
		stroke-width: 1.2;
	}
	.band.mid {
		fill: color-mix(in oklab, var(--chart-2) 10%, var(--die));
		stroke: var(--chart-2);
	}
	.band.top {
		fill: color-mix(in oklab, var(--copper) 12%, var(--die));
		stroke: var(--copper);
	}
	.tier {
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink);
	}
	.sub {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
</style>
