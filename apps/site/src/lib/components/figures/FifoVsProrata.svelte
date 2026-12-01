<script lang="ts">
	/**
	 * The same resting book, two allocation rules, one incoming order of 100. Under
	 * FIFO the oldest order takes the whole fill. Under pro-rata every order at the
	 * price takes a share proportional to its size. The numbers are illustrative.
	 */
	const resting = [
		{ name: 'order A', size: 200, first: true },
		{ name: 'order B', size: 300, first: false },
		{ name: 'order C', size: 500, first: false },
	];
	const incoming = 100;
	const total = resting.reduce((a, r) => a + r.size, 0);

	const fifo = resting.map((r, i) => (i === 0 ? incoming : 0));
	const prorata = resting.map((r) => Math.round((r.size / total) * incoming));
</script>

<figure class="compare">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Who gets the fill</h3>
		<p class="lede">
			One incoming order of 100 against three resting orders of 200, 300 and 500 at the same price.
		</p>
	</div>
	<div class="panels">
		<div class="panel">
			<p class="plabel">Price-time priority (FIFO)</p>
			{#each resting as r, i (r.name)}
				<div class="orow">
					<span class="oname">{r.name}</span>
					<span class="osize tabular">{r.size}</span>
					<span class="fill fifo" style={`width: ${(fifo[i]! / incoming) * 100}%`}>
						{#if fifo[i]! > 0}{fifo[i]}{/if}
					</span>
				</div>
			{/each}
			<p class="pnote">The oldest order takes all 100. Queue position is everything.</p>
		</div>
		<div class="panel">
			<p class="plabel">Pro-rata</p>
			{#each resting as r, i (r.name)}
				<div class="orow">
					<span class="oname">{r.name}</span>
					<span class="osize tabular">{r.size}</span>
					<span class="fill pro" style={`width: ${(prorata[i]! / incoming) * 100}%`}>
						{#if prorata[i]! > 0}{prorata[i]}{/if}
					</span>
				</div>
			{/each}
			<p class="pnote">Every order takes a share of its size: 20, 30 and 50. Size is rewarded.</p>
		</div>
	</div>
	<figcaption>
		The allocation rule changes who wins, and so it changes the behavior that wins. FIFO makes latency
		and queue position the edge; pro-rata makes size the edge and rewards posting a large order even
		when it arrives late. A strategy tuned on one rule is not tuned on the other.
	</figcaption>
</figure>

<style>
	.compare {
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
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.4rem;
		margin-top: 0.9rem;
	}
	@media (max-width: 620px) {
		.panels {
			grid-template-columns: 1fr;
		}
	}
	.plabel {
		margin: 0 0 0.6rem;
		font-family: var(--font-data);
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--steel);
	}
	.orow {
		display: grid;
		grid-template-columns: 5rem 2.5rem 1fr;
		align-items: center;
		gap: 0.5rem;
		height: 1.6rem;
	}
	.oname {
		font-size: 0.82rem;
	}
	.osize {
		font-size: 0.76rem;
		color: var(--steel);
		text-align: right;
	}
	.fill {
		height: 1.1rem;
		border-radius: 3px;
		font-size: 0.68rem;
		color: var(--die);
		text-align: right;
		padding-right: 0.3rem;
		line-height: 1.1rem;
		box-sizing: border-box;
	}
	.fill.fifo {
		background: var(--chart-3);
	}
	.fill.pro {
		background: var(--chart-1);
	}
	.pnote {
		margin: 0.7rem 0 0;
		font-size: 0.8rem;
		color: var(--steel);
	}
	figcaption {
		margin-top: 0.7rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
