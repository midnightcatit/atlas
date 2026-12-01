<script lang="ts">
	/**
	 * A ripple-carry adder: full adders chained carry to carry. The drawing makes
	 * the cost obvious, the carry has to travel through every stage before the last
	 * sum is valid, so the delay grows in a straight line with the width.
	 */
	const stages = [0, 1, 2, 3];
</script>

<figure class="schematic">
	<svg viewBox="0 0 620 210" role="img" aria-label="Four full adders chained by a ripple carry">
		<line class="wire carry" x1="24" y1="105" x2="60" y2="105" />
		<text class="lab" x="4" y="100">Cin</text>

		{#each stages as i (i)}
			{@const x = 60 + 120 * i}
			{#if i < 3}
				<line class="wire carry" x1={x + 90} y1="105" x2={x + 120} y2="105" />
				<text class="sub carry-lab" x={x + 105} y="98">c{i + 1}</text>
			{/if}
			<rect class="block" x={x} y="70" width="90" height="70" rx="8" />
			<text class="blabel" x={x + 45} y="110">FA {i}</text>
			<line class="wire" x1={x + 24} y1="46" x2={x + 24} y2="70" />
			<line class="wire" x1={x + 60} y1="46" x2={x + 60} y2="70" />
			<text class="sub" x={x + 24} y="40">A{i}</text>
			<text class="sub" x={x + 60} y="40">B{i}</text>
			<line class="wire" x1={x + 45} y1="140" x2={x + 45} y2="166" />
			<text class="sub out" x={x + 45} y="182">S{i}</text>
		{/each}

		<line class="wire carry" x1="510" y1="105" x2="580" y2="105" />
		<text class="lab out" x="560" y="96">Cout</text>
	</svg>
	<figcaption>
		A carry that has to reach the top bit costs a full-adder delay per stage. At sixty-four bits
		that is sixty-four delays deep, which is the problem carry-lookahead exists to solve.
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
		max-width: 40rem;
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
	.wire.carry {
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
		fill: var(--steel);
		text-anchor: middle;
	}
	.sub.out {
		fill: var(--signal);
	}
	.carry-lab {
		fill: var(--copper);
	}
</style>
