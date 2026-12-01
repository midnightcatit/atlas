<script lang="ts">
	/**
	 * A 4:1 multiplexer. Four data lines, two address bits, one output. The caption
	 * makes the point that matters: this is a lookup table, and a lookup table is
	 * how any function of the address bits can be built.
	 */
	const data = ['D0', 'D1', 'D2', 'D3'];
</script>

<figure class="schematic">
	<svg viewBox="0 0 460 270" role="img" aria-label="A four to one multiplexer">
		{#each data as d, i (d)}
			{@const y = 70 + i * 30}
			<line class="wire" x1="40" y1={y} x2="150" y2={y} />
			<text class="lab" x="14" y={y + 4}>{d}</text>
		{/each}

		<line class="wire sel" x1="60" y1="240" x2="210" y2="240" />
		<line class="wire sel" x1="90" y1="240" x2="90" y2="200" />
		<line class="wire sel" x1="130" y1="240" x2="130" y2="200" />
		<text class="sub" x="90" y="258">S0</text>
		<text class="sub" x="130" y="258">S1</text>

		<rect class="block" x="150" y="50" width="150" height="150" rx="8" />
		<text class="blabel" x="225" y="118">4:1</text>
		<text class="blabel" x="225" y="140">mux</text>

		<line class="wire" x1="300" y1="110" x2="420" y2="110" />
		<text class="lab out" x="424" y="114">Y</text>
	</svg>
	<figcaption>
		Feed the data lines the answer column of a truth table and the select lines are the inputs.
		That is a lookup table, and a four-input LUT in an FPGA is exactly this mux over a small
		memory.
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
		stroke-width: 1.5;
	}
	.wire.sel {
		stroke: var(--clock);
	}
	.block {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
		stroke-width: 1.6;
	}
	.blabel {
		font-family: var(--font-data);
		font-size: 14px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.lab {
		font-family: var(--font-data);
		font-size: 13px;
		fill: var(--ink);
	}
	.lab.out {
		fill: var(--signal);
	}
	.sub {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--clock);
		text-anchor: middle;
	}
</style>
