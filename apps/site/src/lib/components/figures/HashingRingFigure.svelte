<script lang="ts">
	/**
	 * Consistent hashing, as a ring. Both keys and nodes are hashed onto the same
	 * circle, and a key belongs to the first node clockwise from it. Adding or
	 * removing a node moves only the keys in the one arc that node owns, instead of
	 * remapping almost everything the way an index-modulo-N scheme does.
	 */
	const cx = 170;
	const cy = 168;
	const r = 118;
	const at = (deg: number, rad: number = r) => {
		const a = (deg * Math.PI) / 180;
		return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
	};
	const nodes = [
		{ name: 'A', deg: -90, color: 'var(--chart-1)' },
		{ name: 'B', deg: 30, color: 'var(--chart-2)' },
		{ name: 'C', deg: 150, color: 'var(--chart-3)' },
	].map((n) => {
		const p = at(n.deg);
		const a = (n.deg * Math.PI) / 180;
		return { ...n, ...p, lx: cx + (r + 26) * Math.cos(a), ly: cy + (r + 26) * Math.sin(a) };
	});
	const keys = [
		{ name: 'k1', deg: -40, to: at(30) },
		{ name: 'k2', deg: 100, to: at(150) },
		{ name: 'k3', deg: -150, to: at(-90) },
	].map((k) => {
		// The label sits radially outside the ring, like the node labels, so it
		// never touches the ring stroke or the key dot on it.
		const lp = at(k.deg, r + 24);
		return { ...k, ...at(k.deg), lx: lp.x, ly: lp.y };
	});
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>The ring, and the arc a node owns</h3>
		<p class="lede">
			Keys and nodes hash to the same circle. A key belongs to the next node clockwise, so a new
			node takes a share from one neighbour and leaves the rest alone.
		</p>
	</div>
	<svg viewBox="0 0 520 340" role="img" aria-label="A ring with three nodes A, B and C, and three keys, each key pointing to the next node clockwise">
		<circle class="ring" cx={cx} cy={cy} r={r} />
		<circle class="ring inner" cx={cx} cy={cy} r={r - 30} />
		{#each nodes as n (n.name)}
			<circle class="node" cx={n.x} cy={n.y} r="10" style={`fill: color-mix(in oklab, ${n.color} 55%, var(--die))`} />
			<text class="nlabel" x={n.lx} y={n.ly}>{n.name}</text>
		{/each}
		{#each keys as k (k.name)}
			<circle class="key" cx={k.x} cy={k.y} r="4.5" />
			<line class="link" x1={k.x} y1={k.y} x2={k.to.x} y2={k.to.y} />
			<text class="klabel" x={k.lx} y={k.ly}>{k.name}</text>
		{/each}
		<text class="cap" x="330" y="60">a key lands on the</text>
		<text class="cap" x="330" y="76">first node clockwise</text>
		<text class="cap note" x="330" y="112">add node D: only the</text>
		<text class="cap note" x="330" y="128">arc it lands in splits,</text>
		<text class="cap note" x="330" y="144">the other keys stay put</text>
	</svg>
	<figcaption>
		Hashing a key modulo the number of nodes looks simpler until the count changes: remove one node
		and almost every key lands somewhere new, which empties every cache at once. Hashing onto a ring
		bounds the damage to one node's arc. The same idea decides which shard holds which row when a
		partitioned store rebalances, and it is why the number of virtual points per node, not the node
		count, is how the load is evened out.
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
	.ring {
		fill: none;
		stroke: var(--hairline-strong);
		stroke-width: 1.4;
	}
	.ring.inner {
		stroke-dasharray: 3 5;
		stroke: var(--hairline);
	}
	.node {
		stroke: var(--die);
		stroke-width: 2;
	}
	.key {
		fill: var(--copper);
	}
	.link {
		stroke: var(--copper);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}
	.nlabel {
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink);
		text-anchor: middle;
		dominant-baseline: middle;
	}
	.klabel {
		font-family: var(--font-data);
		font-size: 10px;
		fill: var(--steel);
		text-anchor: middle;
		dominant-baseline: middle;
	}
	.cap {
		font-family: var(--font-body);
		font-size: 11px;
		fill: var(--steel);
	}
	.cap.note {
		font-family: var(--font-data);
		font-size: 10px;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
