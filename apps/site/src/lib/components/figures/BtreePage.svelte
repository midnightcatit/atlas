<script lang="ts">
	/**
	 * A b-tree, two views. Top: the shape, a shallow tree whose nodes are pages,
	 * with the leaves linked across for range scans. Bottom: one leaf page, drawn
	 * as the file lays it out, a header, a sorted slot array, free space, and the
	 * tuples. A page is the unit the disk reads and writes, so many keys per page
	 * means few pages per lookup.
	 */
	const leaves = [
		{ x: 40, label: 'leaf: 3 9 12' },
		{ x: 250, label: 'leaf: 20 31' },
		{ x: 460, label: 'leaf: 45 52 60' },
	];
	const bands = [
		{ x: 46, w: 78, cls: 'hdr', label: 'header' },
		{ x: 128, w: 150, cls: 'slot', label: 'slot array (sorted offsets)' },
		{ x: 282, w: 108, cls: 'free', label: 'free space' },
		{ x: 394, w: 244, cls: 'tuple', label: 'tuples, one per slot' },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Pages in a tree, and a page in a tree</h3>
		<p class="lede">
			The tree stays shallow because each node is a whole page of keys. The leaves chain left to
			right so a range scan walks sideways without climbing the tree.
		</p>
	</div>
	<svg viewBox="0 0 680 300" role="img" aria-label="A shallow tree of pages on top, and a single leaf page laid out as header, slot array, free space, and tuples below">
		<!-- shape: a shallow tree -->
		<text class="level" x="8" y="42">depth 0</text>
		<rect class="node internal" x="240" y="24" width="200" height="38" rx="5" />
		<text class="ntext" x="340" y="48">internal: 17 | 40</text>
		<text class="level" x="8" y="150">depth 1</text>
		{#each leaves as l, i (l.label)}
			<rect class="node leaf" x={l.x} y="126" width="180" height="38" rx="5" />
			<text class="ntext" x={l.x + 90} y="150">{l.label}</text>
			{#if i < leaves.length - 1}
				<path class="chain" d={`M${l.x + 180} 145 L${l.x + 210} 145`} />
			{/if}
		{/each}
		<path class="edge" d="M300 62 L130 126" />
		<path class="edge" d="M340 62 L340 126" />
		<path class="edge" d="M380 62 L550 126" />

		<!-- one page on disk -->
		<text class="level" x="8" y="200">one leaf page</text>
		<rect class="page" x="46" y="190" width="592" height="86" rx="5" />
		{#each bands as b (b.label)}
			<rect class={b.cls} x={b.x} y="198" width={b.w} height="70" rx="3" />
			<text class="blabel" x={b.x + b.w / 2} y="236">{b.label}</text>
		{/each}
		<text class="note" x="46" y="292">the page is the unit of I/O; a lookup reads one page per level</text>
	</svg>
	<figcaption>
		To find a key the engine reads the root, follows one pointer, and repeats until it reaches a leaf,
		one page read per level. Because a page holds hundreds of keys, a table of a billion rows is only
		a few levels deep. Inserts and deletes keep the pages sorted and the tree balanced by splitting and
		merging pages, which is why a write costs more than a read.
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
		max-width: 40rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin: 0.6rem auto 0;
	}
	.node {
		stroke: var(--hairline-strong);
		stroke-width: 1.5;
	}
	.node.internal {
		fill: color-mix(in oklab, var(--signal) 22%, var(--die));
	}
	.node.leaf {
		fill: color-mix(in oklab, var(--chart-1) 16%, var(--die));
	}
	.ntext {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.edge {
		stroke: var(--steel);
		stroke-width: 1.4;
		fill: none;
	}
	.chain {
		stroke: var(--copper);
		stroke-width: 1.6;
		fill: none;
	}
	.level {
		font-family: var(--font-data);
		font-size: 10px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		fill: var(--steel);
	}
	.page {
		fill: color-mix(in oklab, var(--chart-8) 8%, var(--die));
		stroke: var(--hairline-strong);
		stroke-width: 1.2;
	}
	.hdr {
		fill: color-mix(in oklab, var(--chart-8) 40%, var(--die));
	}
	.slot {
		fill: color-mix(in oklab, var(--chart-3) 30%, var(--die));
	}
	.free {
		fill: var(--sunken);
	}
	.tuple {
		fill: color-mix(in oklab, var(--chart-1) 22%, var(--die));
	}
	.blabel {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--ink);
		text-anchor: middle;
	}
	.note {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
