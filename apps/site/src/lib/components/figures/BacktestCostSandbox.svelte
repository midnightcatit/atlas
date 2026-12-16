<script lang="ts">
	import Sandbox from '$lib/components/interactive/Sandbox.svelte';

	/**
	 * The cost of turnover as a sandbox: set the round-trip cost of a trade and how
	 * often the strategy trades, and watch the annual drag eat the gross edge. The
	 * gross return is held at 12 percent so the drag, cost times turnover, is the
	 * only thing that moves. The default cost is the lab's fee plus slippage, five
	 * basis points each side.
	 */
	const GROSS = 12;

	const inputs = [
		{ id: 'cost', label: 'cost per trade', min: 0, max: 40, step: 1, value: 10, unit: 'bps' },
		{ id: 'turnover', label: 'trades per year', min: 1, max: 500, step: 1, value: 250 },
	];

	function dragPct(cost: number, turnover: number): number {
		return (cost / 10000) * turnover * 100;
	}

	function readout(values: Record<string, number>) {
		const cost = values.cost ?? 0;
		const turnover = values.turnover ?? 0;
		const drag = dragPct(cost, turnover);
		return [
			{ label: 'gross return', value: `${GROSS.toFixed(1)}%` },
			{ label: 'cost drag', value: `${drag.toFixed(1)}%` },
			{ label: 'net return', value: `${(GROSS - drag).toFixed(1)}%` },
		];
	}

	// Geometry for the bars the canvas draws, percent on a vertical axis.
	const W = 560;
	const H = 200;
	const PADL = 20;
	const PADR = 20;
	const PADT = 22;
	const PADB = 30;
	const plotW = W - PADL - PADR;
	const plotH = H - PADT - PADB;
	const LO = -30;
	const HI = 20;
	const sy = (pct: number) => PADT + plotH - ((pct - LO) / (HI - LO)) * plotH;
	const zeroY = sy(0);
	const colW = 120;
	const colX = (i: number) => PADL + (plotW / 2 - colW) / 2 + i * (plotW / 2);
</script>

<figure class="schematic">
	<div class="head">
		<p class="eyebrow">Figure</p>
		<h3>Costs decide the strategy</h3>
		<p class="lede">
			Set the round-trip cost of a trade and how often the strategy trades. The gross edge is held at
			12 percent a year, so the only thing that moves is the drag, cost times turnover, and whether
			anything is left of the edge after it.
		</p>
	</div>

	<Sandbox {inputs} {readout}>
		{#snippet canvas(values)}
			{@const cost = values.cost ?? 0}
			{@const turnover = values.turnover ?? 0}
			{@const net = GROSS - dragPct(cost, turnover)}
			{@const bars = [
				{ label: 'gross', v: GROSS, color: 'var(--chart-4)' },
				{ label: 'net', v: net, color: 'var(--signal)' },
			]}
			<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gross return and net return after the cost drag">
				<line x1={PADL} y1={zeroY} x2={W - PADR} y2={zeroY} stroke="var(--hairline-strong)" stroke-width="1" />
				{#each bars as bar, i (bar.label)}
					{@const top = bar.v >= 0 ? sy(bar.v) : zeroY}
					{@const bottom = bar.v >= 0 ? zeroY : sy(bar.v)}
					<rect
						x={colX(i)}
						y={top}
						width={colW}
						height={Math.max(1, bottom - top)}
						rx="3"
						fill={bar.color}
						opacity="0.85"
					/>
					<text x={colX(i) + colW / 2} y={bar.v >= 0 ? top - 6 : bottom + 14} text-anchor="middle" class="cap">
						{bar.label} {bar.v.toFixed(0)}%
					</text>
				{/each}
				<text x={W - PADR} y={PADT + 4} text-anchor="end" class="cap">annual return, percent</text>
			</svg>
		{/snippet}
	</Sandbox>

	<figcaption>
		A high-turnover strategy lives or dies on the cost per trade. The drag is cost times turnover, so
		halving the cost or halving the trading rate buys back the same amount, and a gross edge that looks
		healthy can be entirely consumed before it reaches the account.
	</figcaption>
</figure>

<style>
	.schematic {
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
		margin: 0 0 0.9rem;
		font-size: 0.86rem;
		color: var(--steel);
		max-width: 44rem;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.cap {
		font-family: var(--font-data);
		font-size: 11px;
		fill: var(--steel);
	}
	figcaption {
		margin-top: 0.6rem;
		font-size: 0.83rem;
		color: var(--steel);
	}
</style>
