<script lang="ts">
	/**
	 * A set-reset latch drawn as two cross-coupled NOR gates. The two wires that
	 * loop around the outside are the whole point: each gate's output feeds the
	 * other's input, and that loop is the memory. Hand-drawn svg in the site
	 * palette, not a mermaid sketch.
	 */
</script>

<figure class="schematic">
	<svg viewBox="0 0 360 250" role="img" aria-label="Two cross-coupled NOR gates forming a set-reset latch">
		<!-- cross-coupling, wrapped around the outside -->
		<path class="wire" d="M250 70 L250 215 L95 215 L95 160 L140 160" />
		<path class="wire" d="M250 150 L250 25 L95 25 L95 80 L140 80" />

		<!-- gates -->
		<circle class="gate" cx="170" cy="70" r="32" />
		<text class="glabel" x="170" y="75">NOR</text>
		<circle class="gate" cx="170" cy="150" r="32" />
		<text class="glabel" x="170" y="155">NOR</text>
		<circle class="bubble" cx="206" cy="70" r="4" />
		<circle class="bubble" cx="206" cy="150" r="4" />

		<!-- inputs -->
		<line class="wire" x1="30" y1="60" x2="140" y2="60" />
		<text class="lab" x="12" y="64">R</text>
		<line class="wire" x1="30" y1="140" x2="140" y2="140" />
		<text class="lab" x="12" y="144">S</text>

		<!-- outputs -->
		<line class="wire" x1="210" y1="70" x2="300" y2="70" />
		<text class="out" x="306" y="74">Q</text>
		<line class="wire" x1="210" y1="150" x2="300" y2="150" />
		<text class="out" x="306" y="154">Q&#8242;</text>
		<circle class="dot" cx="250" cy="70" r="3" />
		<circle class="dot" cx="250" cy="150" r="3" />
	</svg>
	<figcaption>
		Pulse R and Q latches high; pulse S and it flips. Drive both at once and the two outputs race,
		which is why the raw cell is never used bare.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 0.8rem 1rem 0.6rem;
	}
	.schematic svg {
		display: block;
		width: 100%;
		height: auto;
		max-width: 26rem;
		margin: 0 auto;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
		text-align: center;
	}
	.wire {
		fill: none;
		stroke: var(--steel);
		stroke-width: 1.6;
	}
	.gate {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
	}
	.bubble {
		fill: var(--die);
		stroke: var(--hairline-strong);
		stroke-width: 1.4;
	}
	.dot {
		fill: var(--copper);
	}
	.glabel {
		font-family: var(--font-data);
		font-size: 13px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.lab,
	.out {
		font-family: var(--font-data);
		font-size: 14px;
		fill: var(--ink);
	}
	.out {
		fill: var(--signal);
	}
</style>
