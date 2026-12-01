<script lang="ts">
	/**
	 * The three version numbers and when each one moves. A major bump may break a
	 * caller, a minor bump adds without breaking, and a patch only fixes. The
	 * colours match the reading order so the rule and the example line up: the box
	 * and its example both move the same number.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>MAJOR.MINOR.PATCH, and what changes each</h3>
		<p class="lede">The promise a version number makes to everyone who depends on the code.</p>
	</div>
	<svg
		viewBox="0 0 660 260"
		role="img"
		aria-label="A version number split into major, minor, and patch, with the rule and an example for bumping each one"
	>
		<rect class="box major" x="60" y="40" width="170" height="66" rx="9" />
		<rect class="box minor" x="245" y="40" width="170" height="66" rx="9" />
		<rect class="box patch" x="430" y="40" width="170" height="66" rx="9" />
		<text class="dot" x="238" y="82" text-anchor="middle">.</text>
		<text class="dot" x="423" y="82" text-anchor="middle">.</text>

		<text class="num major" x="145" y="82" text-anchor="middle">MAJOR</text>
		<text class="num minor" x="330" y="82" text-anchor="middle">MINOR</text>
		<text class="num patch" x="515" y="82" text-anchor="middle">PATCH</text>

		<text class="rule" x="145" y="140" text-anchor="middle">may break callers</text>
		<text class="rule" x="330" y="140" text-anchor="middle">adds, does not break</text>
		<text class="rule" x="515" y="140" text-anchor="middle">fixes, does not break</text>

		<text class="mono major" x="145" y="180" text-anchor="middle">1.9.0 to 2.0.0</text>
		<text class="mono minor" x="330" y="180" text-anchor="middle">2.3.1 to 2.4.0</text>
		<text class="mono patch" x="515" y="180" text-anchor="middle">2.4.6 to 2.4.7</text>

		<text class="foot" x="330" y="228" text-anchor="middle">the lockfile records the exact version actually installed, whatever the range allows</text>
	</svg>
	<figcaption>
		The promise is a contract between the maintainer and everyone who depends on the package. It is only a promise: the lockfile is what makes it real, by pinning the exact version and its hash so a range like `^1.2.0` cannot quietly resolve to something new between two builds.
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
	.box {
		stroke-width: 1.4;
	}
	.box.major {
		fill: color-mix(in oklab, var(--copper) 14%, var(--die));
		stroke: var(--copper);
	}
	.box.minor {
		fill: color-mix(in oklab, var(--signal) 12%, var(--die));
		stroke: var(--signal);
	}
	.box.patch {
		fill: color-mix(in oklab, var(--clock) 12%, var(--die));
		stroke: var(--clock);
	}
	.num {
		font-family: var(--font-data);
		font-size: 13px;
		font-weight: 500;
	}
	.num.major {
		fill: var(--copper);
	}
	.num.minor {
		fill: var(--signal);
	}
	.num.patch {
		fill: var(--clock);
	}
	.dot {
		font-family: var(--font-data);
		font-size: 30px;
		fill: var(--steel);
	}
	.rule {
		font-family: var(--font-display);
		font-size: 11px;
		fill: var(--ink);
	}
	.mono {
		font-family: var(--font-data);
		font-size: 10px;
	}
	.mono.major {
		fill: var(--copper);
	}
	.mono.minor {
		fill: var(--signal);
	}
	.mono.patch {
		fill: var(--clock);
	}
	.foot {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
</style>
