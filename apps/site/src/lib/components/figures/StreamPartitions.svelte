<script lang="ts">
	/**
	 * A topic split into partitions. Order holds inside a partition and nowhere
	 * else, and a consumer group assigns each partition to exactly one consumer. Two
	 * groups read the same topic independently, which is how one log serves both a
	 * shared workload and a second reader without copying the data.
	 */
	const partitions = [
		{ id: 'P0', keys: ['a1', 'a2', 'a3'], owner: 'C1', group: 'a' as const },
		{ id: 'P1', keys: ['b1', 'b2'], owner: 'C2', group: 'a' as const },
		{ id: 'P2', keys: ['a4', 'c1'], owner: 'C1', group: 'a' as const },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Partitions order, groups scale</h3>
		<p class="lede">
			One topic, three partitions, two consumer groups. A key owns a partition, so two events with
			the same key stay in order. A group hands each partition to one consumer, so scaling is capped
			by the partition count.
		</p>
	</div>
	<svg viewBox="0 0 680 360" role="img" aria-label="A topic split into three partitions, each with ordered keys, read by two consumer groups that assign partitions to distinct consumers">
		{#each partitions as p, i (p.id)}
			{@const y = 44 + i * 66}
			<text class="pname" x="16" y={y + 26}>{p.id}</text>
			{#each p.keys as k, j (k)}
				<rect class="cell" x={70 + j * 66} y={y} width="56" height="40" rx="5" />
				<text class="key" x={98 + j * 66} y={y + 25} text-anchor="middle">{k}</text>
			{/each}
			<line class="arrow" x1={70 + p.keys.length * 66} y1={y + 20} x2={400} y2={y + 20} marker-end="url(#sp)" />
		{/each}
		<defs>
			<marker id="sp" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
				<path d="M0,0 L6,3 L0,6 Z" fill="var(--steel)" />
			</marker>
		</defs>

		<!-- Group A -->
		<rect class="group-box a" x="404" y="34" width="260" height="200" rx="10" />
		<text class="group-title" x="418" y="56">group A</text>
		<rect class="cons" x="418" y="70" width="230" height="46" rx="6" />
		<text class="cons-label" x="533" y="98" text-anchor="middle">C1 owns P0, P2</text>
		<rect class="cons" x="418" y="126" width="230" height="46" rx="6" />
		<text class="cons-label" x="533" y="154" text-anchor="middle">C2 owns P1</text>
		<text class="group-note" x="418" y="196">each partition to exactly one consumer</text>
		<text class="group-note" x="418" y="214">all of P0, a1 then a2 then a3, in order</text>

		<!-- Group B -->
		<rect class="group-box b" x="404" y="252" width="260" height="94" rx="10" />
		<text class="group-title" x="418" y="274">group B</text>
		<rect class="cons b" x="418" y="286" width="230" height="28" rx="6" />
		<text class="cons-label" x="533" y="305" text-anchor="middle">one consumer reads all three</text>
		<text class="group-note" x="418" y="334">a second reader, same topic, no copy</text>
	</svg>
	<figcaption>
		The key on the left ("a" or "b") decides the partition, which is why the key is a correctness
		choice. Consumer groups are the unit of parallelism: four consumers on a three-partition topic
		leaves one idle, and a group can never run more consumers in parallel than there are partitions.
		Adding a partition later reshuffles which key lands where, so the decision is expensive to revisit.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.8rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.6rem auto 0;
	}
	.pname {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	.cell {
		fill: color-mix(in oklab, var(--chart-4) 24%, var(--die));
		stroke: var(--chart-4);
		stroke-width: 1.2;
	}
	.key {
		font-family: var(--font-data);
		font-size: 12px;
		fill: var(--ink);
	}
	.arrow {
		stroke: var(--steel);
		stroke-width: 1.2;
	}
	.group-box {
		fill: var(--sunken);
		stroke: var(--hairline);
	}
	.group-box.a {
		stroke: var(--chart-1);
	}
	.group-box.b {
		stroke: var(--chart-3);
	}
	.group-title {
		font-family: var(--font-display);
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
	}
	.cons {
		fill: color-mix(in oklab, var(--chart-1) 18%, var(--die));
		stroke: var(--chart-1);
		stroke-width: 1.2;
	}
	.cons.b {
		fill: color-mix(in oklab, var(--chart-3) 18%, var(--die));
		stroke: var(--chart-3);
	}
	.cons-label {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
	}
	.group-note {
		font-family: var(--font-body);
		font-size: 9.5px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
