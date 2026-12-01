<script lang="ts">
	/**
	 * The master-slave D flip-flop as a block diagram: two latches in series on
	 * opposite clock phases, so the value is captured once per edge and held the
	 * rest of the time. Hand-drawn svg in the site palette.
	 */
</script>

<figure class="schematic">
	<svg viewBox="0 0 470 210" role="img" aria-label="Master latch and slave latch in series forming a D flip-flop">
		<!-- data path -->
		<line class="wire" x1="24" y1="90" x2="90" y2="90" />
		<text class="lab" x="8" y="94">D</text>
		<line class="wire" x1="220" y1="90" x2="250" y2="90" />
		<line class="wire" x1="380" y1="90" x2="448" y2="90" />
		<text class="out" x="452" y="94">Q</text>

		<!-- clock rail -->
		<line class="wire clk" x1="60" y1="180" x2="400" y2="180" />
		<text class="lab" x="18" y="184">CLK</text>
		<line class="wire clk" x1="155" y1="180" x2="155" y2="130" />
		<line class="wire clk" x1="315" y1="180" x2="315" y2="130" />
		<circle class="bubble" cx="155" cy="134" r="4" />

		<!-- latches -->
		<rect class="block" x="90" y="50" width="130" height="80" rx="8" />
		<text class="blabel" x="155" y="82">master</text>
		<text class="sub" x="155" y="102">open on CLK = 0</text>
		<rect class="block" x="250" y="50" width="130" height="80" rx="8" />
		<text class="blabel" x="315" y="82">slave</text>
		<text class="sub" x="315" y="102">open on CLK = 1</text>
	</svg>
	<figcaption>
		The master is transparent while the clock is low, the slave while it is high. In between, the
		value is frozen, so state changes once per edge, everywhere at once.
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
		max-width: 32rem;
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
	.wire.clk {
		stroke: var(--copper);
	}
	.block {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
	}
	.bubble {
		fill: var(--die);
		stroke: var(--copper);
		stroke-width: 1.4;
	}
	.blabel {
		font-family: var(--font-display);
		font-size: 14px;
		font-weight: 600;
		fill: var(--ink);
		text-anchor: middle;
	}
	.sub {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--steel);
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
