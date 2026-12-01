<script lang="ts">
	/**
	 * Two flip-flops in a row on the destination clock: the standard synchronizer.
	 * A signal from another clock can arrive at any moment, so it gets a full clock
	 * period to settle before the rest of the logic reads it. Hand-drawn svg.
	 */
</script>

<figure class="schematic">
	<svg viewBox="0 0 470 200" role="img" aria-label="Two flip-flops in series synchronizing an asynchronous input">
		<line class="wire" x1="20" y1="95" x2="120" y2="95" />
		<text class="lab" x="6" y="70">async in</text>
		<text class="sub" x="6" y="86">(any clock)</text>
		<line class="wire" x1="210" y1="95" x2="270" y2="95" />
		<line class="wire" x1="360" y1="95" x2="448" y2="95" />
		<text class="out" x="392" y="70">stable</text>
		<text class="sub" x="404" y="86">to logic</text>

		<line class="wire clk" x1="80" y1="172" x2="390" y2="172" />
		<text class="lab" x="20" y="176">CLK</text>
		<line class="wire clk" x1="165" y1="172" x2="165" y2="135" />
		<line class="wire clk" x1="315" y1="172" x2="315" y2="135" />

		<rect class="block" x="120" y="60" width="90" height="70" rx="8" />
		<text class="blabel" x="165" y="100">FF1</text>
		<rect class="block" x="270" y="60" width="90" height="70" rx="8" />
		<text class="blabel" x="315" y="100">FF2</text>
	</svg>
	<figcaption>
		A metastable value from stage 1 has a whole clock to settle before stage 2 reads it, which is
		what turns an unbounded risk into a mean time between failures you can quote.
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
	.blabel {
		font-family: var(--font-data);
		font-size: 13px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.lab,
	.out {
		font-family: var(--font-data);
		font-size: 13px;
		fill: var(--ink);
	}
	.out {
		fill: var(--signal);
	}
	.sub {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
</style>
