<script lang="ts">
	/**
	 * The same five keys, two shapes. Insert 1, 2, 3, 4, 5 in order with no
	 * rebalancing and every node hangs off the right, so the tree is a chain and a
	 * lookup walks all five. Rebalance it and the height drops, so the same lookup
	 * touches three nodes. The rotation that does the local rework is sketched in
	 * the middle.
	 */
	type Pt = { k: string; x: number; y: number };
	const chain: Pt[] = [
		{ k: '1', x: 70, y: 56 },
		{ k: '2', x: 118, y: 92 },
		{ k: '3', x: 166, y: 128 },
		{ k: '4', x: 214, y: 164 },
		{ k: '5', x: 262, y: 200 },
	];
	const leaves: Pt[] = [
		{ k: '1', x: 540, y: 140 },
		{ k: '3', x: 576, y: 140 },
		{ k: '5', x: 604, y: 140 },
		{ k: '7', x: 640, y: 140 },
	];
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Balance is the whole promise of a search tree</h3>
		<p class="lede">Sorted inserts without rebalancing give a chain. Rotations restore a short tree, so a lookup costs the height, not the count.</p>
	</div>
	<svg
		viewBox="0 0 680 320"
		role="img"
		aria-label="A binary search tree degenerates into a chain when keys are inserted in order, while a rotation restores a balanced tree of the same keys"
	>
		<text class="panel" x="40" y="30">sorted inserts, no rebalance</text>
		<line class="edge" x1="70" y1="56" x2="118" y2="92" />
		<line class="edge" x1="118" y1="92" x2="166" y2="128" />
		<line class="edge" x1="166" y1="128" x2="214" y2="164" />
		<line class="edge" x1="214" y1="164" x2="262" y2="200" />
		{#each chain as n (n.k)}
			<circle class="node" cx={n.x} cy={n.y} r="16" />
			<text class="ntxt" x={n.x} y={n.y + 4} text-anchor="middle">{n.k}</text>
		{/each}
		<text class="note" x="70" y="242">height = 5, lookup walks every node</text>

		<line class="divider" x1="360" y1="30" x2="360" y2="250" />
		<text class="panel" x="400" y="30">one rotation of 2 and 3</text>
		<line class="edge" x1="440" y1="80" x2="400" y2="120" />
		<line class="edge" x1="440" y1="80" x2="480" y2="120" />
		<circle class="node" cx="440" cy="80" r="16" />
		<text class="ntxt" x="440" y="84" text-anchor="middle">2</text>
		<circle class="node old" cx="400" cy="120" r="16" />
		<text class="ntxt" x="400" y="124" text-anchor="middle">1</text>
		<circle class="node active" cx="480" cy="120" r="16" />
		<text class="ntxt" x="480" y="124" text-anchor="middle">3</text>
		<path class="turn" d="M470 104 q18 -8 26 6" marker-end="url(#m2m-arrow-rot)" />
		<text class="note" x="392" y="160">3 moves up, 2 moves down</text>

		<text class="panel" x="560" y="30">balanced</text>
		<line class="edge" x1="590" y1="70" x2="558" y2="104" />
		<line class="edge" x1="590" y1="70" x2="622" y2="104" />
		<line class="edge" x1="558" y1="104" x2="540" y2="140" />
		<line class="edge" x1="558" y1="104" x2="576" y2="140" />
		<line class="edge" x1="622" y1="104" x2="604" y2="140" />
		<line class="edge" x1="622" y1="104" x2="640" y2="140" />
		<circle class="node" cx="590" cy="70" r="15" />
		<text class="ntxt" x="590" y="74" text-anchor="middle">4</text>
		<circle class="node" cx="558" cy="104" r="15" />
		<text class="ntxt" x="558" y="108" text-anchor="middle">2</text>
		<circle class="node" cx="622" cy="104" r="15" />
		<text class="ntxt" x="622" y="108" text-anchor="middle">6</text>
		{#each leaves as n (n.k)}
			<circle class="node" cx={n.x} cy={n.y} r="14" />
			<text class="ntxt" x={n.x} y={n.y + 4} text-anchor="middle">{n.k}</text>
		{/each}
		<text class="note" x="536" y="182">height = 3, log2(7) ≈ 3</text>

		<defs>
			<marker id="m2m-arrow-rot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
				<path d="M0 0 L10 5 L0 10 z" fill="var(--clock)" />
			</marker>
		</defs>
	</svg>
	<figcaption>
		An AVL tree keeps the height difference at every node within one; a red-black tree allows a looser balance for cheaper updates. Either gives a height of order log n, which is what turns a million-key lookup into about twenty comparisons instead of a million.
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
		max-width: 46rem;
		margin: 0.6rem auto 0;
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
	.panel {
		font-family: var(--font-display);
		font-size: 11.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.node {
		fill: color-mix(in oklab, var(--signal) 14%, var(--die));
		stroke: var(--signal);
		stroke-width: 1.3;
	}
	.node.active {
		fill: color-mix(in oklab, var(--copper) 22%, var(--die));
		stroke: var(--copper);
	}
	.node.old {
		fill: var(--sunken);
		stroke: var(--hairline-strong);
	}
	.ntxt {
		font-family: var(--font-data);
		font-size: 10.5px;
		fill: var(--ink);
	}
	.edge {
		stroke: var(--steel);
		stroke-width: 1.2;
	}
	.divider {
		stroke: var(--hairline);
		stroke-width: 1;
		stroke-dasharray: 4 4;
	}
	.note {
		font-family: var(--font-data);
		font-size: 9.5px;
		fill: var(--steel);
	}
	.turn {
		fill: none;
		stroke: var(--clock);
		stroke-width: 1.6;
	}
</style>
