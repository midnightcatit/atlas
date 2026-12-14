<script lang="ts">
	/**
	 * A slot in the LTE resource grid: subcarriers up the side, OFDM symbols across
	 * the bottom, and one resource block outlined, twelve subcarriers wide and one slot
	 * long. The scheduler hands these blocks out to users, and the grid is why cellular
	 * shares a band among many phones without anyone taking turns in a queue.
	 */
	const SUBCS = 12;
	const SYMBOLS = 14;
	const CELL = 18;
	const OX = 46;
	const OY = 20;

	const cells: { x: number; y: number }[] = [];
	for (let r = 0; r < SUBCS; r++) {
		for (let c = 0; c < SYMBOLS; c++) {
			cells.push({ x: OX + c * CELL, y: OY + r * CELL });
		}
	}
	const width = OX + SYMBOLS * CELL + 48;
	const height = OY + SUBCS * CELL + 30;
</script>

<figure class="grid">
	<div class="head">
		<p class="eyebrow">Structure</p>
		<h3>A grid in time and frequency</h3>
		<p class="lede">
			The LTE resource grid: each small box is one subcarrier for one OFDM symbol. The outlined
			block is a resource block, twelve subcarriers by one slot. The scheduler fills the grid with
			many users at once.
		</p>
	</div>

	<svg viewBox="0 0 {width} {height}" role="img" aria-label="LTE resource grid with one resource block highlighted">
		{#each cells as c (c.x + '-' + c.y)}
			<rect x={c.x} y={c.y} width={CELL - 2} height={CELL - 2} rx="1" fill="var(--wash)" opacity="0.55" />
		{/each}
		<rect x={OX} y={OY} width={CELL * 7 - 2} height={CELL * SUBCS - 2} rx="2"
			fill="var(--signal)" opacity="0.25" stroke="var(--signal)" />
		<text x={OX + 4} y={OY + 14} class="cap">one resource block = 12 subcarriers, 180 kHz</text>

		<text x="8" y={OY + CELL * 6} class="cap" transform={`rotate(-90 8 ${OY + CELL * 6})`}>subcarriers (15 kHz each)</text>
		<text x={OX} y={height - 12} class="cap">14 OFDM symbols = one 1 ms subframe (two 0.5 ms slots)</text>
	</svg>

	<figcaption>
		The grid is the medium divided into small pieces the scheduler can assign. A user gets some
		blocks, gets them again in the next slot if the load allows, and the pattern changes every
		millisecond. That is why a cellular link can carry many small flows at once without the
		contention a WiFi link pays, and why the scheduler is where most of the latency and fairness
		decisions are made.
	</figcaption>
</figure>

<style>
	.grid {
		margin: 1.8rem 0;
		border: 1px solid var(--hairline);
		border-radius: var(--radius-lg);
		background: var(--die);
		padding: 1rem 1.1rem 0.9rem;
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
		width: 100%;
		height: auto;
		max-width: 34rem;
		margin-top: 0.7rem;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.5rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
