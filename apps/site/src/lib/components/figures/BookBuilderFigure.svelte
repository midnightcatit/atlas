<script lang="ts">
	/**
	 * The limit order book, driven by hand. Two sorted lists of resting orders, one
	 * gap between them. Post an order inside the spread and it becomes the new best
	 * price, cancel the top and the next level takes over, and the spread, midpoint,
	 * and top-of-book imbalance move with it. The starting book and the cancel
	 * behavior are the lab's, in integer ticks.
	 */
	type Side = 'buy' | 'sell';
	interface Order {
		id: number;
		side: Side;
		price: number;
		qty: number;
	}

	const START: Order[] = [
		{ id: 1, side: 'buy', price: 9999, qty: 500 },
		{ id: 2, side: 'buy', price: 9998, qty: 900 },
		{ id: 3, side: 'buy', price: 9997, qty: 1500 },
		{ id: 4, side: 'sell', price: 10001, qty: 300 },
		{ id: 5, side: 'sell', price: 10002, qty: 800 },
		{ id: 6, side: 'sell', price: 10003, qty: 1200 },
	];

	let orders = $state<Order[]>(START.map((o) => ({ ...o })));
	let nextId = $state(7);

	const bids = $derived(
		orders.filter((o) => o.side === 'buy').sort((a, b) => b.price - a.price || a.id - b.id),
	);
	const asks = $derived(
		orders.filter((o) => o.side === 'sell').sort((a, b) => a.price - b.price || a.id - b.id),
	);
	const bestBid = $derived(bids[0] ?? null);
	const bestAsk = $derived(asks[0] ?? null);
	const spread = $derived(bestBid && bestAsk ? bestAsk.price - bestBid.price : null);
	const midpoint = $derived(bestBid && bestAsk ? (bestBid.price + bestAsk.price) / 2 : null);
	const imbalance = $derived(
		bestBid && bestAsk ? bestBid.qty / (bestBid.qty + bestAsk.qty) : null,
	);
	const maxQty = $derived(Math.max(1, ...orders.map((o) => o.qty)));
	const asksDesc = $derived([...asks].reverse());

	function post(side: Side) {
		const price =
			side === 'buy'
				? bestBid
					? bestBid.price + 1
					: bestAsk
						? bestAsk.price - 1
						: 10000
				: bestAsk
					? bestAsk.price - 1
					: bestBid
						? bestBid.price + 1
						: 10000;
		orders = [...orders, { id: nextId++, side, price, qty: 200 }];
	}
	function cancelTop(side: Side) {
		const top = side === 'buy' ? bestBid : bestAsk;
		if (top) orders = orders.filter((o) => o.id !== top.id);
	}
	function reset() {
		orders = START.map((o) => ({ ...o }));
		nextId = 7;
	}

	const bar = (qty: number) => `${(qty / maxQty) * 100}%`;
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Two sorted lists, one gap</h3>
		<p class="lede">
			Post an order inside the spread, or cancel the top of a side, and watch the best bid, the best
			ask, the spread, and the midpoint respond. Prices are integer ticks, so nothing drifts.
		</p>
	</div>

	<div class="book">
		<div class="rows">
			{#each asksDesc as a (a.id)}
				<div class="row ask">
					<span class="price tabular">{a.price}</span>
					<span class="cell"><i class="askbar" style={`width: ${bar(a.qty)}`}></i></span>
					<span class="size tabular">{a.qty}</span>
				</div>
			{/each}
			<div class="spreadrow tabular">
				spread {spread ?? 'n/a'} · midpoint {midpoint !== null ? midpoint.toFixed(1) : 'n/a'}
			</div>
			{#each bids as b (b.id)}
				<div class="row bid">
					<span class="size tabular">{b.qty}</span>
					<span class="cell"><i class="bidbar" style={`width: ${bar(b.qty)}`}></i></span>
					<span class="price tabular">{b.price}</span>
				</div>
			{/each}
		</div>
	</div>

	<div class="readout" aria-live="polite">
		<span>best bid</span>
		<b class="tabular">{bestBid ? `${bestBid.price} x ${bestBid.qty}` : 'none'}</b>
		<span class="op">·</span>
		<span>best ask</span>
		<b class="tabular">{bestAsk ? `${bestAsk.price} x ${bestAsk.qty}` : 'none'}</b>
		<span class="op">·</span>
		<span>imbalance</span>
		<b class="tabular">{imbalance !== null ? `${Math.round(imbalance * 100)}% bid` : 'n/a'}</b>
	</div>

	<div class="controls">
		<button type="button" onclick={() => post('buy')}>Post bid</button>
		<button type="button" onclick={() => post('sell')}>Post ask</button>
		<button type="button" onclick={() => cancelTop('buy')}>Cancel best bid</button>
		<button type="button" onclick={() => cancelTop('sell')}>Cancel best ask</button>
		<button type="button" onclick={reset}>Reset</button>
	</div>

	<figcaption>
		The best bid is the highest buy, the best ask the lowest sell, and the spread is the gap between
		them. Cancelling the order that set the best price walks the top of book to the next level, which
		is why a local copy of the book has to apply every cancel in order. The imbalance at the top is the
		ratio of resting bid size to ask size, a weak but real signal of the next move.
	</figcaption>
</figure>

<style>
	.schematic {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 1.1rem;
	}
	.head h3 {
		font-size: 1.02rem;
		margin: 0.2rem 0 0.2rem;
	}
	.lede {
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 42rem;
	}
	.rows {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.row {
		display: grid;
		grid-template-columns: 4.5rem 1fr 4rem;
		align-items: center;
		gap: 0.5rem;
	}
	.row.bid .price {
		text-align: right;
	}
	.row.ask .price {
		font-weight: 600;
	}
	.price {
		font-size: 0.85rem;
		color: var(--ink);
	}
	.cell {
		position: relative;
		height: 1.1rem;
		background: var(--sunken);
		border-radius: 4px;
	}
	.row.ask .cell {
		display: flex;
		justify-content: flex-end;
	}
	.cell i {
		display: block;
		height: 100%;
		border-radius: 4px;
	}
	.askbar {
		background: color-mix(in oklab, var(--copper) 55%, var(--die));
	}
	.bidbar {
		background: color-mix(in oklab, var(--chart-1) 55%, var(--die));
	}
	.size {
		font-size: 0.8rem;
		color: var(--steel);
	}
	.row.bid .size {
		text-align: right;
	}
	.spreadrow {
		margin: 0.25rem 0;
		padding: 0.2rem 0;
		border-top: 1px dashed var(--hairline-strong);
		border-bottom: 1px dashed var(--hairline-strong);
		font-size: 0.75rem;
		color: var(--steel);
		text-align: center;
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.8rem;
		font-size: 0.82rem;
		color: var(--steel);
	}
	.readout b {
		font-size: 0.95rem;
		color: var(--ink);
	}
	.op {
		color: var(--hairline-strong);
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
		margin-top: 0.7rem;
	}
	.controls button {
		border: 1px solid var(--hairline-strong);
		border-radius: 999px;
		padding: 0.3rem 0.85rem;
		font: inherit;
		font-size: 0.82rem;
		color: var(--ink);
		background: none;
		cursor: pointer;
	}
	.controls button:hover {
		border-color: var(--signal);
		color: var(--signal);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
