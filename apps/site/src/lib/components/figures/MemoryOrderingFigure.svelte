<script lang="ts">
	/**
	 * Why a data race is more than an unlucky interleaving. Thread 1 writes a payload
	 * and then a flag. Its own store to the payload can sit in the store buffer while
	 * the store to the flag reaches memory, so thread 2 can see the flag set and the
	 * payload still empty. The acquire and release pair is what drains the buffer
	 * before the flag is published.
	 */
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>A write you made is not yet a write they can see</h3>
		<p class="lede">Thread 1's store buffer holds its own writes back; thread 2 can observe them out of order.</p>
	</div>
	<svg
		viewBox="0 0 660 320"
		role="img"
		aria-label="Thread one writes payload then flag; the payload write waits in a store buffer while the flag write reaches memory, so thread two reads the flag set but the payload empty"
	>
		<!-- Thread 1 -->
		<text class="thead" x="20" y="30">thread 1</text>
		<rect class="op" x="20" y="44" width="180" height="30" rx="5" />
		<text class="optxt" x="110" y="64" text-anchor="middle">x = 1</text>
		<rect class="op" x="20" y="84" width="180" height="30" rx="5" />
		<text class="optxt" x="110" y="104" text-anchor="middle">flag = 1</text>

		<!-- store buffer -->
		<rect class="buf" x="230" y="44" width="150" height="70" rx="6" />
		<text class="buftitle" x="305" y="66" text-anchor="middle">store buffer</text>
		<text class="bufitem" x="305" y="88" text-anchor="middle">x = 1 (pending)</text>
		<line class="hold" x1="200" y1="59" x2="230" y2="59" />
		<line class="reach" x1="200" y1="99" x2="420" y2="99" />

		<!-- memory -->
		<rect class="mem" x="420" y="84" width="200" height="30" rx="5" />
		<text class="memtxt" x="520" y="104" text-anchor="middle">memory: flag = 1</text>

		<!-- Thread 2 -->
		<text class="thead" x="20" y="170">thread 2</text>
		<rect class="op" x="20" y="184" width="200" height="30" rx="5" />
		<text class="optxt" x="120" y="204" text-anchor="middle">read flag (sees 1)</text>
		<rect class="op bad" x="20" y="224" width="200" height="30" rx="5" />
		<text class="optxt" x="120" y="244" text-anchor="middle">read x (sees 0)</text>

		<line class="observe" x1="220" y1="199" x2="420" y2="99" />
		<line class="observe" x1="220" y1="239" x2="305" y2="114" />

		<text class="note" x="440" y="180">what the source says: flag is set only</text>
		<text class="note" x="440" y="196">after x. what thread 2 sees: flag set,</text>
		<text class="note" x="440" y="212">x still zero. a release store on the flag</text>
		<text class="note" x="440" y="228">drains the buffer first, and then the</text>
		<text class="note" x="440" y="244">reader sees x = 1.</text>
	</svg>
	<figcaption>
		No interleaving of the two threads' source lines produces this outcome, yet the hardware does it on its own. That is why a data race is undefined behaviour and not merely a coin toss: the mental model of turns is wrong, and the memory model is the fix.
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
	.thead {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.op {
		fill: color-mix(in oklab, var(--chart-3) 16%, var(--die));
		stroke: var(--chart-3);
		stroke-width: 1.3;
	}
	.op.bad {
		fill: color-mix(in oklab, var(--copper) 20%, var(--die));
		stroke: var(--copper);
	}
	.optxt {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.buf {
		fill: color-mix(in oklab, var(--clock) 14%, var(--die));
		stroke: var(--clock);
		stroke-width: 1.3;
		stroke-dasharray: 5 3;
	}
	.buftitle {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--clock);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.bufitem {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.mem {
		fill: color-mix(in oklab, var(--chart-1) 16%, var(--die));
		stroke: var(--chart-1);
		stroke-width: 1.3;
	}
	.memtxt {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.hold {
		stroke: var(--clock);
		stroke-width: 1.4;
		stroke-dasharray: 4 3;
	}
	.reach {
		stroke: var(--chart-1);
		stroke-width: 1.4;
	}
	.observe {
		stroke: var(--copper);
		stroke-width: 1.2;
		stroke-dasharray: 3 3;
	}
	.note {
		font-family: var(--font-body);
		font-size: 10.5px;
		fill: var(--steel);
	}
</style>
