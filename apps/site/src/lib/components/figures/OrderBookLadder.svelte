<script lang="ts">
	/**
	 * The limit order book as a ladder. Asks rest above, bids below, and the spread
	 * is the gap in the middle. Bar length is the resting size at that price, drawn
	 * to scale. The sizes and prices are illustrative.
	 */
	const asks = [
		{ price: '100.03', size: 1200 },
		{ price: '100.02', size: 800 },
		{ price: '100.01', size: 300 },
	];
	const bids = [
		{ price: '99.99', size: 500 },
		{ price: '99.98', size: 900 },
		{ price: '99.97', size: 1500 },
	];
	const maxSize = Math.max(...asks.map((a) => a.size), ...bids.map((b) => b.size));
	const w = (n: number) => `${(n / maxSize) * 100}%`;
</script>

<figure class="ladder">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Two sorted lists, one gap</h3>
		<p class="lede">
			Resting size at each price. The best ask is the lowest sell, the best bid the highest buy, and
			the spread sits between them.
		</p>
	</div>
	<div class="book" role="img" aria-label="A limit order book ladder with asks above and bids below, and a spread between the best ask and best bid">
		<div class="cols">
			<span>bid size</span>
			<span>price</span>
			<span>ask size</span>
		</div>
		{#each asks as a (a.price)}
			<div class="row ask">
				<div class="side left"></div>
				<div class="price tabular">{a.price}</div>
				<div class="side right">
					<span class="bar askbar" style={`width: ${w(a.size)}`}></span>
					<span class="sz tabular">{a.size}</span>
				</div>
			</div>
		{/each}
		<div class="row spread">
			<div class="side left"></div>
			<div class="spread-label">spread 0.02</div>
			<div class="side right"></div>
		</div>
		{#each bids as b (b.price)}
			<div class="row bid">
				<div class="side left">
					<span class="sz tabular">{b.size}</span>
					<span class="bar bidbar" style={`width: ${w(b.size)}`}></span>
				</div>
				<div class="price tabular">{b.price}</div>
				<div class="side right"></div>
			</div>
		{/each}
	</div>
	<figcaption>
		The best ask is 100.01 with 300 shares, the best bid is 99.99 with 500 shares, so the quoted spread
		is 0.02 and the midpoint is 100.00. A market buy of 1000 shares fills 300 at 100.01, then 700 at
		100.02, and pays an average price worse than the top of book. That walk up the ladder is the
		slippage.
	</figcaption>
</figure>

<style>
	.ladder {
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
	.book {
		margin-top: 0.8rem;
		font-size: 0.82rem;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 6rem 1fr;
		font-family: var(--font-data);
		font-size: 0.66rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--steel);
		padding-bottom: 0.3rem;
		border-bottom: 1px solid var(--hairline);
	}
	.cols span:nth-child(1) {
		text-align: right;
	}
	.cols span:nth-child(3) {
		text-align: left;
	}
	.cols span:nth-child(2) {
		text-align: center;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr 6rem 1fr;
		align-items: center;
		height: 1.7rem;
	}
	.price {
		text-align: center;
		color: var(--ink);
	}
	.side {
		display: flex;
		align-items: center;
		height: 1.2rem;
		gap: 0.4rem;
	}
	.side.left {
		justify-content: flex-end;
	}
	.side.right {
		justify-content: flex-start;
	}
	.bar {
		height: 100%;
		border-radius: 3px;
	}
	.askbar {
		background: color-mix(in oklab, var(--copper) 60%, var(--die));
	}
	.bidbar {
		background: color-mix(in oklab, var(--chart-4) 65%, var(--die));
	}
	.sz {
		font-size: 0.72rem;
		color: var(--steel);
	}
	.row.spread {
		height: 1.5rem;
	}
	.spread-label {
		text-align: center;
		font-family: var(--font-data);
		font-size: 0.68rem;
		color: var(--copper);
		border-top: 1px dashed var(--hairline-strong);
		border-bottom: 1px dashed var(--hairline-strong);
		line-height: 1.4rem;
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
